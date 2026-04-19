# Gutenberg AI Block Generator

A WordPress plugin that generates Gutenberg blocks from natural language prompts using Anthropic or OpenAI.

## Features

- Natural language to Gutenberg block generation
- Anthropic and OpenAI provider support
- Provider-specific API key and model settings
- Saves generated blocks as real files
- Auto-registers generated blocks in Gutenberg
- Block library with per-block CSS editing

## Requirements

- WordPress 6.2+
- PHP 8.1+
- Write permissions to `wp-content/plugins/gutenberg-ai-generator/generated-blocks/blocks/`

## Usage

1. Go to `AI Blocks -> Settings`
2. Enter your provider API key and model
3. Generate a block from the `Generator` tab
4. Save the block
5. Refresh or reopen the Gutenberg editor and insert it

## Folder Structure

```text
gutenberg-ai-generator/
|-- admin/
|   |-- app.js
|   `-- app.css
|-- docs/
|   `-- ARCHITECTURE.md
|-- generated-blocks/
|   `-- blocks/
|       `-- {slug}/
|           |-- block.json
|           |-- index.js
|           |-- index.asset.php
|           `-- style.css
|-- includes/
|   |-- admin/
|   |   `-- class-admin-page.php
|   |-- api/
|   |   `-- class-rest-api.php
|   |-- blocks/
|   |   |-- class-block-registrar.php
|   |   `-- class-block-writer.php
|   |-- core/
|   |   `-- class-plugin-config.php
|   `-- providers/
|       |-- class-provider-base.php
|       |-- class-provider-factory.php
|       |-- class-provider-anthropic.php
|       `-- class-provider-openai.php
`-- gutenberg-ai-generator.php
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the responsibility split and architectural notes.

## REST API

- `POST /wp-json/block-gen/v1/generate`
- `POST /wp-json/block-gen/v1/save`
- `GET /wp-json/block-gen/v1/blocks`
- `DELETE /wp-json/block-gen/v1/blocks/{slug}`
- `GET /wp-json/block-gen/v1/blocks/{slug}/css`
- `POST /wp-json/block-gen/v1/blocks/{slug}/css`
- `GET /wp-json/block-gen/v1/settings`
- `POST /wp-json/block-gen/v1/settings`

## Notes

- Generated blocks are plain JavaScript blocks with no build step.
- New blocks are available in Gutenberg after saving and refreshing the editor.
