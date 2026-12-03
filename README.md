# CerasAI cURL Cookbook

Copy-pasteable `curl` shell scripts and validated JSON payloads for every workflow on the [CerasAI Inference API](https://docs.cerasai.com) (`https://api.cerasai.cloud/v1`).

---

## English

### Recipes (`recipes/`)
1. `01-list-models.sh` — Public `GET /v1/models` catalog & live pricing
2. `02-chat-completion.sh` — Standard `POST /v1/chat/completions`
3. `03-streaming-sse.sh` — SSE streaming with final `usage`
4. `04-anthropic-messages.sh` — Anthropic-compatible `POST /v1/messages`
5. `05-tool-calling.sh` — Native JSON Schema tool calling
6. `06-structured-json.sh` — Strict `json_schema` structured outputs
7. `07-vision-image-url.sh` — Multimodal image input (`image_url`)
8. `08-reasoning-control.sh` — Low-latency `reasoning_effort: "none"`

### Usage
```bash
export CERASAI_API_KEY="sk-ceras-your-api-key"
bash recipes/01-list-models.sh
bash recipes/02-chat-completion.sh
```

### Validate & Test
```bash
npm test
```

---

## Bahasa Indonesia

Kumpulan skrip `curl` siap pakai dan payload JSON tervalidasi untuk seluruh alur kerja [API Inferensi CerasAI](https://docs.cerasai.com/id) (`https://api.cerasai.cloud/v1`).

### Penggunaan & Pengujian
```bash
export CERASAI_API_KEY="sk-ceras-api-key-anda"
npm test
bash recipes/01-list-models.sh
bash recipes/02-chat-completion.sh
```

## License
MIT — see [LICENSE](./LICENSE).
