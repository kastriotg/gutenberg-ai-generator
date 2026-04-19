# Architecture

## Overview

The plugin is organized by responsibility instead of keeping all runtime classes flat under `includes/`.

## Folder layout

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

## Responsibility split

- `gutenberg-ai-generator.php`
  Bootstraps the plugin and wires WordPress hooks.
- `includes/core/`
  Shared runtime configuration and option defaults.
- `includes/admin/`
  WordPress admin-page registration and asset loading.
- `includes/api/`
  REST controllers and request/response handling.
- `includes/blocks/`
  Generated-block filesystem operations and block registration.
- `includes/providers/`
  AI provider adapters and provider resolution.
- `admin/`
  The admin SPA and styles.
- `generated-blocks/`
  Runtime output written by the generator.

## Architectural principles

- Keep WordPress hook registration close to bootstrap.
- Keep provider-specific HTTP logic inside provider classes only.
- Keep filesystem writes isolated in block services.
- Keep REST handlers thin: validate, delegate, return.
- Keep defaults and plugin paths centralized in one config class.

## Suggested next steps

- Split the large `admin/app.js` into view modules if a build step is introduced later.
- Add a dedicated settings service instead of using `get_option()` directly in multiple classes.
- Replace ad-hoc logging with a small shared logger abstraction if diagnostics continue to grow.
