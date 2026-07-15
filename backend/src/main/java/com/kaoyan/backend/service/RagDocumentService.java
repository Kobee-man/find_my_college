package com.kaoyan.backend.service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.kaoyan.backend.common.BusinessException;

import lombok.extern.slf4j.Slf4j;

/**
 * 把管理员上传的文档转发到 Python RAG 服务的 /ingest/document(multipart)。
 *
 * <p>用 JDK HttpClient 手工拼 multipart/form-data body。强制 HTTP/1.1
 * (同 ChatController:uvicorn 拒绝 HTTP/2 的 h2c upgrade)。RAG 同步解析切块入库,
 * 返回其 JSON 原文(含 chunks 数)。
 */
@Slf4j
@Service
public class RagDocumentService {

    private final String ragBaseUrl;
    private final Duration timeout;
    private final HttpClient http;

    public RagDocumentService(
            @Value("${rag.base-url}") String ragBaseUrl,
            @Value("${rag.timeout-seconds}") long timeoutSeconds) {
        this.ragBaseUrl = ragBaseUrl;
        this.timeout = Duration.ofSeconds(timeoutSeconds);
        this.http = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    /**
     * 转发文件到 RAG。成功返回 RAG 的 JSON 响应体字符串;RAG 返回 4xx/5xx 时抛业务异常。
     */
    public String forward(MultipartFile file, String sourceNote, Long uploadedBy) {
        String boundary = "----kaoyanBoundary" + System.nanoTime();
        byte[] body;
        try {
            body = buildMultipart(boundary, file, sourceNote, uploadedBy);
        } catch (IOException e) {
            throw new BusinessException(50001, "读取上传文件失败: " + e.getMessage());
        }

        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(ragBaseUrl + "/ingest/document"))
                .timeout(timeout)
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                .build();
        try {
            HttpResponse<String> resp = http.send(req,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (resp.statusCode() >= 400) {
                log.warn("RAG 文档入库失败 status={} body={}", resp.statusCode(), resp.body());
                throw new BusinessException(40010,
                        "文档解析入库失败(RAG " + resp.statusCode() + "): " + extractDetail(resp.body()));
            }
            return resp.body();
        } catch (IOException | InterruptedException e) {
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            throw new BusinessException(50002, "转发 RAG 失败: " + e.getMessage());
        }
    }

    /** 拼 multipart body:file 字段 + source_note + uploaded_by 两个文本字段。 */
    private byte[] buildMultipart(String boundary, MultipartFile file,
                                  String sourceNote, Long uploadedBy) throws IOException {
        String dash = "--";
        String crlf = "\r\n";
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        // 文本字段
        List<String[]> fields = new ArrayList<>();
        fields.add(new String[]{"source_note", sourceNote == null ? "" : sourceNote});
        if (uploadedBy != null) {
            fields.add(new String[]{"uploaded_by", String.valueOf(uploadedBy)});
        }
        for (String[] f : fields) {
            out.write((dash + boundary + crlf).getBytes(StandardCharsets.UTF_8));
            out.write(("Content-Disposition: form-data; name=\"" + f[0] + "\"" + crlf + crlf)
                    .getBytes(StandardCharsets.UTF_8));
            out.write(f[1].getBytes(StandardCharsets.UTF_8));
            out.write(crlf.getBytes(StandardCharsets.UTF_8));
        }

        // 文件字段
        String filename = file.getOriginalFilename() == null ? "upload" : file.getOriginalFilename();
        out.write((dash + boundary + crlf).getBytes(StandardCharsets.UTF_8));
        out.write(("Content-Disposition: form-data; name=\"file\"; filename=\""
                + filename + "\"" + crlf).getBytes(StandardCharsets.UTF_8));
        out.write(("Content-Type: application/octet-stream" + crlf + crlf)
                .getBytes(StandardCharsets.UTF_8));
        out.write(file.getBytes());
        out.write(crlf.getBytes(StandardCharsets.UTF_8));

        // 结束边界
        out.write((dash + boundary + dash + crlf).getBytes(StandardCharsets.UTF_8));
        return out.toByteArray();
    }

    /** 从 RAG 的错误 JSON 里粗取 detail 字段(FastAPI 风格),取不到就原样返回。 */
    private String extractDetail(String body) {
        if (body == null) return "";
        int i = body.indexOf("\"detail\"");
        return i >= 0 ? body.substring(i) : body;
    }
}
