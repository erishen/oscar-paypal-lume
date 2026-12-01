# 前端 overlay：基于已含完整 C 二进制的旧镜像，只覆盖 web/dist（CSS contain 改动）。
# 无 RUN 步骤（避免 amd64 模拟执行）；旧 CSS 成孤儿但 index.html 只引用新 hash，无功能影响。
# 绕过 QEMU 跨架构重编 C 工程。
FROM oscar-paypal-lume:20261125-223916
COPY . /app/web/dist/
