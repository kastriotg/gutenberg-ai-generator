# Architecture

## Overview

Gutenberg AI Block Generator is a WordPress admin plugin that turns natural-language prompts into saved Gutenberg blocks.

The plugin has five main runtime areas:

- Bootstrap and hook wiring in `gutenberg-ai-generator.php`
- A React-style admin SPA in `admin/app.js`
- A REST API layer in `includes/api/class-rest-api.php`
- Provider adapters in `includes/providers/`
- Generated block persistence and registration in `includes/blocks/`

At a high level, the flow is:

1. An admin user opens `AI Blocks`.
2. The admin app calls the plugin REST API.
3. The REST layer resolves the selected AI provider and delegates generation or refinement.
4. The provider returns normalized block data.
5. Saving writes block files into `generated-blocks/blocks/{slug}/`.
6. On the next WordPress `init`, those saved blocks are auto-registered from disk.

## Folder Layout

```text
gutenberg-ai-generator/
|-- admin/
|   |-- app.css
|   `-- app.js
|-- docs/
|   `-- ARCHITECTURE.md
|-- generated-blocks/
|   `-- blocks/
|       `-- {slug}/
|           |-- block.json
|           |-- index.asset.php
|           |-- index.js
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
|       |-- class-provider-anthropic.php
|       |-- class-provider-base.php
|       |-- class-provider-factory.php
|       |-- class-provider-gemini.php
|       |-- class-provider-groq.php
|       |-- class-provider-openai-compatible.php
|       |-- class-provider-openai.php
|       |-- class-provider-together.php
|       `-- class-provider-xai.php
`-- gutenberg-ai-generator.php
```

## Bootstrap

`gutenberg-ai-generator.php` is the composition root.

Responsibilities:

- Loads the config class first
- Defines plugin-wide constants such as `GAIG_VERSION` and `GAIG_BLOCKS_DIR`
- Requires all runtime classes
- Registers WordPress hooks
- Runs activation setup

Current hooks:

- `init` -> `GAIG_Block_Registrar::register_all()`
- `rest_api_init` -> `GAIG_REST_API::register_routes()`
- `admin_menu` -> `GAIG_Admin_Page::add_menu()`
- `register_activation_hook()` -> `GAIG_Plugin_Config::activate()`

This keeps bootstrapping simple and leaves feature logic inside focused classes.

## Configuration and State

`includes/core/class-plugin-config.php` centralizes plugin constants, paths, and default options.

It currently owns:

- Plugin version
- Plugin directory and URL resolution
- Generated blocks directory resolution
- Default option values for every provider API key and model
- Default active provider
- Activation-time setup

Activation currently:

- Creates `generated-blocks/blocks/`
- Seeds missing WordPress options via `add_option()`

Persistent state is split between:

- WordPress options for provider credentials, models, and the active provider
- The filesystem for saved/generated block assets

## Admin UI

The admin page is registered by `GAIG_Admin_Page` and rendered into a single root container: `#gaig-app`.

`includes/admin/class-admin-page.php` is intentionally thin:

- Adds the top-level `AI Blocks` admin menu entry
- Enqueues `admin/app.js` and `admin/app.css`
- Exposes the REST nonce, API base URL, and plugin URL through `wp_localize_script()`

`admin/app.js` is a client-side SPA built directly on WordPress packages without a build step.

Primary UI areas:

- `GeneratorTab`
  Handles prompt entry, provider selection, reference image upload, generation, refinement chat, code preview, and save.
- `LibraryTab`
  Lists saved generated blocks, loads and edits `style.css`, and deletes blocks.
- `SettingsTab`
  Manages API keys, per-provider models, and the default active provider.

Important frontend traits:

- Provider metadata is duplicated in the client for labels, colors, placeholders, and image-reference support.
- The app keeps conversation history only in memory for the current page session.
- Reference images are converted to data URLs in the browser and sent through the REST API.
- The UI supports provider switching per generation, even if a different default provider is stored in settings.

## REST API Layer

`GAIG_REST_API` is the boundary between the admin app and backend services.

Namespace:

- `block-gen/v1`

Routes:

- `POST /generate`
- `POST /save`
- `POST /refine`
- `GET /blocks`
- `DELETE /blocks/{slug}`
- `GET /blocks/{slug}/css`
- `POST /blocks/{slug}/css`
- `GET /settings`
- `POST /settings`

Common design choices:

- Every route requires `manage_options`
- Validation is done close to route registration
- Handlers stay mostly orchestration-focused
- Errors are returned as `WP_Error` with explicit HTTP status data
- Debug logging is available when `WP_DEBUG` is enabled

### Request Flows

#### Generate

1. Accept prompt, optional provider, and optional reference images.
2. Resolve the provider through `GAIG_Provider_Factory`.
3. Call `->generate()`.
4. Return normalized `block_data` to the SPA without writing files yet.

#### Refine

1. Accept a follow-up message, current `block_data`, optional history, and optional reference images.
2. Resolve the provider again.
3. Call `->refine()` with the current block snapshot plus chat history.
4. Return updated `block_data` and a short assistant reply for the UI.

#### Save

1. Accept normalized `block_data`.
2. Derive the block slug from `block_name`.
3. Delegate file creation to `GAIG_Block_Writer::write()`.
4. Return the saved slug.

#### Library and Settings

- Library routes delegate directly to `GAIG_Block_Registrar` for listing, CSS reads/writes, and deletion.
- Settings routes read/write WordPress options for every known provider in `GAIG_Provider_Factory::PROVIDERS`.

## Provider Architecture

The provider layer is built around a shared contract in `GAIG_Provider_Base`.

Base responsibilities:

- Define the generation/refinement interface
- Normalize reference-image payloads
- Build system prompts
- Build refinement prompts
- Parse provider responses into a shared block-data shape

Expected normalized block payload:

- `block_name`
- `title`
- `description`
- `attributes`
- `edit_js`
- `save_js`
- `style_css`

### Provider Types

`GAIG_Provider_Anthropic`

- Talks directly to Anthropic's Messages API
- Builds Anthropic-specific content payloads for text and images

`GAIG_Provider_OpenAI_Compatible`

- Shared base for OpenAI-style chat-completions APIs
- Handles request construction, headers, HTTP transport, and response extraction

Providers extending the OpenAI-compatible base:

- `GAIG_Provider_OpenAI`
- `GAIG_Provider_Groq`
- `GAIG_Provider_XAI`
- `GAIG_Provider_Together`

`GAIG_Provider_Gemini`

- Separate implementation because its request and multimodal payload shape differ from the OpenAI-compatible APIs

### Provider Resolution

`GAIG_Provider_Factory` is the source of truth for supported providers.

It owns:

- Valid provider keys
- Provider labels
- Default models
- Instance resolution

Supported providers today:

- `anthropic`
- `openai`
- `groq`
- `xai`
- `together`
- `gemini`

## Generated Block Persistence

Generated blocks are saved as real block folders under `generated-blocks/blocks/{slug}/`.

`GAIG_Block_Writer` writes four files:

- `block.json`
- `index.js`
- `index.asset.php`
- `style.css`

Implementation details:

- `block.json` is written as Block API version 3 metadata
- `index.js` is assembled by wrapping AI-generated `edit_js` and `save_js` bodies inside `registerBlockType(...)`
- The generated editor script depends only on WordPress core block packages
- `style.css` is saved exactly from the normalized block payload

This approach deliberately avoids a build pipeline for generated blocks.

## Block Registration and Library Services

`GAIG_Block_Registrar` treats the filesystem as the source of truth for saved generated blocks.

Responsibilities:

- Scan `generated-blocks/blocks/*/block.json`
- Register every discovered block on `init`
- Return block metadata for the admin library
- Read and update saved CSS
- Delete generated block folders

A saved block becomes available to Gutenberg after it exists on disk and WordPress runs `register_all()` again, which is why the UI tells the user to refresh or reopen the editor.

## End-to-End Runtime Flow

```text
Admin UI
  -> REST API
  -> Provider Factory
  -> Provider
  -> normalized block_data
  -> save request
  -> Block Writer
  -> generated-blocks/blocks/{slug}/
  -> next WordPress init
  -> Block Registrar
  -> register_block_type(...)
```

## Architectural Boundaries

The codebase currently follows these boundaries well:

- WordPress hook wiring stays in bootstrap or thin integration classes
- REST handlers orchestrate instead of embedding provider or filesystem details
- Provider-specific HTTP behavior stays inside provider classes
- Filesystem writes stay in block services
- Config defaults and path resolution stay centralized

## Current Tradeoffs

- `admin/app.js` is still a single large file, which is workable now but will get harder to maintain as UI logic grows.
- Provider metadata exists in both PHP and JS, so labels, default models, and capability flags can drift.
- Saved generated blocks use raw filesystem operations instead of a stronger storage abstraction.
- Conversation history is session-local in the browser and is not persisted server-side.
- Block deletion uses simple directory cleanup and assumes only flat generated file contents.

## Good Next Refactors

- Split `admin/app.js` into smaller UI modules once a build step or lightweight bundling setup is introduced.
- Expose provider metadata from PHP to JS so provider labels, defaults, and capability flags live in one source of truth.
- Add a dedicated settings service if option handling becomes more complex.
- Add a small filesystem utility or repository layer if generated block management keeps expanding.
- Add more formal validation for incoming `block_data` before writing files to disk.
