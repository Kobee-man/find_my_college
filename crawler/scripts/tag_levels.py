"""静态权威标签打标 · 统一入口(985 / 211 / 双一流)。

各名单均来自官方权威源,见对应 list 数据文件的出处注释。
按校名精确匹配 + 更名映射,未匹配项列出待人工核查。

用法:
  python -m scripts.tag_levels --dry          # 全部对账,不写库
  python -m scripts.tag_levels                # 全部写库(幂等)
  python -m scripts.tag_levels --only 985     # 只处理某一项
"""
import argparse
import sys

sys.path.insert(0, ".")

from yanjing.tagger import tag_universities
from yanjing.shuangyiliu_list import SHUANGYILIU_2022, RENAMED as SY_RENAMED
from yanjing.project985_list import PROJECT_985, RENAMED as P985_RENAMED
from yanjing.project211_list import PROJECT_211, RENAMED as P211_RENAMED, SPLIT as P211_SPLIT

# 标签 → (名单, 更名映射, 拆分映射)
TAG_SETS = {
    "双一流": (SHUANGYILIU_2022, SY_RENAMED, {}),
    "985": (PROJECT_985, P985_RENAMED, {}),
    "211": (PROJECT_211, P211_RENAMED, P211_SPLIT),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true", help="只对账不写库")
    ap.add_argument("--only", help="只处理指定标签(如 985 / 双一流)")
    args = ap.parse_args()

    items = TAG_SETS
    if args.only:
        if args.only not in TAG_SETS:
            print(f"未知标签 {args.only},可选:{list(TAG_SETS)}")
            sys.exit(1)
        items = {args.only: TAG_SETS[args.only]}

    for tag, (names, renamed, split) in items.items():
        tag_universities(tag, names, renamed, args.dry, split)


if __name__ == "__main__":
    main()
