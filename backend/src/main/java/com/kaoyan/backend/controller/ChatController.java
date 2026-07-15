package com.kaoyan.backend.controller;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.extern.slf4j.Slf4j;

/**
 * RAG 问答转发:把 /api/chat 请求透传到 Python RAG 微服务,SSE 流式回传前端。
 *
 * <p>后端是 Spring MVC(servlet)栈,用 {@link SseEmitter} + 后台线程 + JDK
 * {@link HttpClient} 阻塞逐行读取 RAG 的 SSE 流并原样 emit,不引入 WebFlux。
 * RAG 侧 SSE 格式:{@code event: token/done} + {@code data: {...}}(见 rag/app/main.py)。
 */
@Slf4j
@Tag(name = "问答", description = "RAG 流式问答(SSE 透传到 Python 服务)")
@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final String ragBaseUrl;
    private final Duration timeout;
    private final HttpClient http;
    // 转发是阻塞 IO,用独立线程池承接,避免占用容器请求线程
    private final ExecutorService pool = Executors.newCachedThreadPool();

    public ChatController(
            @Value("${rag.base-url}") String ragBaseUrl,
            @Value("${rag.timeout-seconds}") long timeoutSeconds) {
        this.ragBaseUrl = ragBaseUrl;
        this.timeout = Duration.ofSeconds(timeoutSeconds);
        this.http = HttpClient.newBuilder()
                // 强制 HTTP/1.1:默认 HTTP/2 会发 Upgrade 头,uvicorn 视为非法请求 → body 丢失 422
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    @Operation(summary = "流式问答(SSE):转发到 RAG 服务,逐 token 透传")
    @PostMapping(produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter chat(@RequestBody byte[] body) {
        // 收原始字节透传:避免 Spring 用平台默认字符集解码 body 再重编码破坏中文
        SseEmitter emitter = new SseEmitter(timeout.toMillis() + 30_000);
        pool.submit(() -> forward(body, emitter));
        return emitter;
    }

    /** 后台线程:阻塞读取 RAG 的 SSE,按 event/data 逐条透传给前端。 */
    private void forward(byte[] body, SseEmitter emitter) {
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(ragBaseUrl + "/chat"))
                .timeout(timeout)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                .build();
        try {
            HttpResponse<java.io.InputStream> resp =
                    http.send(req, HttpResponse.BodyHandlers.ofInputStream());
            if (resp.statusCode() >= 400) {
                emitter.send(SseEmitter.event().name("error")
                        .data("{\"detail\":\"RAG 服务返回 " + resp.statusCode() + "\"}"));
                emitter.complete();
                return;
            }
            relaySse(resp.body(), emitter);
            emitter.complete();
        } catch (IOException | InterruptedException e) {
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            log.warn("RAG 转发失败: {}", e.toString());
            emitter.completeWithError(e);
        }
    }

    /**
     * 解析上游 SSE 逐行流并重新 emit。上游一条事件形如:
     * <pre>event: token\ndata: {"text":"..."}\n\n</pre>
     * 我们攒够一条(遇空行)后再转发,保留 event 名与 data 原文。
     */
    private void relaySse(java.io.InputStream in, SseEmitter emitter)
            throws IOException {
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(in, StandardCharsets.UTF_8))) {
            String eventName = null;
            StringBuilder data = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isEmpty()) {
                    // 空行 = 一条事件结束,flush
                    if (data.length() > 0 || eventName != null) {
                        SseEmitter.SseEventBuilder ev = SseEmitter.event();
                        if (eventName != null) {
                            ev.name(eventName);
                        }
                        ev.data(data.toString(), MediaType.APPLICATION_JSON);
                        emitter.send(ev);
                    }
                    eventName = null;
                    data.setLength(0);
                } else if (line.startsWith("event:")) {
                    eventName = line.substring("event:".length()).trim();
                } else if (line.startsWith("data:")) {
                    if (data.length() > 0) {
                        data.append('\n');
                    }
                    data.append(line.substring("data:".length()).trim());
                }
                // 其余行(注释/id 等)忽略
            }
        }
    }
}
