+++
title = "Not Just Models: The First Tools on Archipelag.io"
description = "Archipelag.io now runs small, useful tools next to its AI models: resize, compress and convert images, render SVGs, detect a text's language, turn JSON into code types. Plus SDKs on PyPI and npm."
date = 2026-12-13

[extra]
category = "Product"
author = "Raffael Schneider"
image = "/og/not-just-models.png"
scene = "cargo"
+++

Can Archipelag.io do anything besides chat and images? As of this week, yes. Six tools now run on the network, on the same Islands that answer your prompts, through the same API.

## Six tools

Each tool is a Cargo, like the models. You send it input, an Island runs it, you get the result back, usually within a few seconds.

- **Image Resize** (`resize`): scale an image to a given width and height.
- **Compress Image** (`compress-image`): make an image smaller as JPEG, PNG or WebP, at the quality you choose.
- **Convert Image** (`convert-image`): turn an image into PNG, JPEG, WebP, AVIF, TIFF, GIF and more.
- **SVG to PNG** (`svg-to-png`): render an SVG at the size you need.
- **Language Detect** (`language-detect`): tell which language a text is in, with a confidence score.
- **JSON to Types** (`json-to-types`): turn a JSON sample into TypeScript, Python or Go types.

Give JSON to Types a sample with nested objects, and it writes a named type for each:

```json
{"id": 1, "name": "Ada", "orders": [{"id": 7, "total": 12}, {"id": 8, "total": 3.5, "note": "gift"}]}
```

```typescript
export interface Order {
  id: number;
  total: number;
  note?: string;
}

export interface User {
  id: number;
  name: string;
  orders: Order[];
}
```

`note` appears in only one of the orders, so it is marked optional. All six tools are on the [catalog page](/cargo/?format=containers), with what each one needs and what a Job costs in credits.

## How an Island runs them

Models are files the Island loads into llama.cpp. Tools are small programs, packed as container images, so they need Docker on the Island. Running someone else's program on your machine needs a tight box, and the Island builds one:

- **No network.** The tool cannot reach the internet or your local network.
- **No privileges.** The container drops every Linux capability and cannot gain new ones. It has a cap on processes, and no swap.
- **Only the memory it asks for.** Each Cargo states what it needs, and the Island gives it that plus some headroom. An Island that cannot spare the memory is not sent the Job, so it never runs out halfway.
- **Exactly the published image.** Our build pipeline signs tool images, and the Island can check those signatures before it runs one. We will make the check mandatory soon.

Two more things protect Islands. Only Islands with Docker, on Island 0.11.0 or later, are sent these Jobs. And when a tool rejects its input, say an image it cannot read, the Job fails with the tool's own message, and the Island loses no Karma for it.

We checked every tool before switching it on, with the inputs its documentation describes. Four of the six did not work: one returned every JSON sample as a plain string, one ignored the format you asked for, one could not read SVG text, and one crashed on start. All four are fixed, and each tool then ran real Jobs on a production Island. More tools from the catalog will follow the same way, a few at a time.

## SDKs on PyPI and npm

The Python and JavaScript SDKs are now published, version 0.3.0:

```sh
pip install archipelag
npm install @archipelag/sdk
```

Calling a tool from Python takes a few lines:

```python
import json
from archipelag import Client

client = Client(api_key="ak_...")

job = client.create_job("json-to-types", {
    "json": json.dumps({"id": 1, "name": "Ada", "tags": ["admin"]}),
    "language": "go",
    "root_name": "User",
})
job = client.wait_for_job(job.id)
print(job.result["types"])
```

```go
type User struct {
	Id   int64    `json:"id"`
	Name string   `json:"name"`
	Tags []string `json:"tags"`
}
```

The same SDKs chat with any model and generate images. Version 0.3.0 matches what the API actually returns, which the earlier versions did not, and `@archipelag/react` adds React hooks on top. See the [Python](https://docs.archipelag.io/sdks/python/) and [JavaScript](https://docs.archipelag.io/sdks/javascript/) docs.

## Smaller changes

- Generated images are stored with their Job, so the API returns them after the fact. Before, you only saw an image if you were watching the stream at the moment it arrived.
- New chats start on Qwen3.5 4B, a small model that fits most Islands.
- Islands can now run models whose weights come in several files. None is in the catalog yet, but large models no longer have to fit in one file.

## Try it

- **Use the tools:** create an API key under [Settings](https://app.archipelag.io/settings), pick a tool on the [catalog page](/cargo/?format=containers), and copy its API example.
- **Run them on your Island:** update to 0.11.0 and install Docker. Your Island then offers tools along with models. New here? [Run an Island](/news/run-an-island/) walks you through it.
- **Full details:** the [Island changelog](https://docs.archipelag.io/changelog/).
