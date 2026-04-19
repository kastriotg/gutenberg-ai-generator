<?php
defined( 'ABSPATH' ) || exit;

/**
 * Abstract base for AI providers.
 * Each provider must implement generate() and return parsed block data or WP_Error.
 */
abstract class GAIG_Provider_Base {

    /**
     * Send the prompt to the AI provider and return structured block data.
     *
     * @param  string $prompt  Natural language block description.
     * @return array|\WP_Error Parsed block data array or WP_Error.
     */
    abstract public function generate( string $prompt, ?array $reference_images = null );

    /**
     * Refine an existing generated block using a follow-up instruction.
     *
     * @param string $instruction Follow-up user request.
     * @param array  $current_block Current block JSON structure.
     * @param array  $history Prior chat messages.
     * @return array|\WP_Error
     */
    public function refine( string $instruction, array $current_block, array $history = [], ?array $reference_images = null ) {
        return new \WP_Error( 'not_supported', 'This provider does not support iterative refinement.' );
    }

    /**
     * Normalize a reference image payload coming from the admin app.
     *
     * @param mixed $reference_image Potential image payload.
     * @return array|null
     */
    protected function normalize_reference_image( $reference_image ): ?array {
        if ( ! is_array( $reference_image ) ) {
            return null;
        }

        $name = sanitize_file_name( (string) ( $reference_image['name'] ?? '' ) );
        $mime = sanitize_mime_type( (string) ( $reference_image['mime'] ?? '' ) );
        $data = trim( (string) ( $reference_image['data_url'] ?? '' ) );

        if ( '' === $data || 0 !== strpos( $data, 'data:image/' ) ) {
            return null;
        }

        return [
            'name'     => $name,
            'mime'     => $mime,
            'data_url' => $data,
        ];
    }

    /**
     * Normalize a list of reference images.
     *
     * @param mixed $reference_images Potential list payload.
     * @return array<int, array{name:string,mime:string,data_url:string}>
     */
    protected function normalize_reference_images( $reference_images ): array {
        if ( ! is_array( $reference_images ) ) {
            return [];
        }

        $normalized = [];

        foreach ( $reference_images as $reference_image ) {
            $image = $this->normalize_reference_image( $reference_image );
            if ( $image ) {
                $normalized[] = $image;
            }
        }

        return array_slice( $normalized, 0, 6 );
    }

    // -----------------------------------------------------------------------
    // Shared helpers
    // -----------------------------------------------------------------------

    /**
     * The system prompt is identical for all providers — only the HTTP call differs.
     */
    protected function get_system_prompt(): string {
        return <<<'PROMPT'
You are an expert WordPress Gutenberg block developer. Your ONLY job is to generate valid Gutenberg block code based on user prompts.

You MUST respond with ONLY a raw JSON object — no markdown, no explanation, no code fences. Just pure JSON.

The JSON must follow this exact schema:
{
  "block_name": "generated/{slug}",
  "title": "Human Readable Title",
  "description": "Short description",
  "attributes": {
    "attributeName": { "type": "string|boolean|number|object|array", "default": "..." }
  },
  "edit_js": "// Body of edit function — code inside edit: function(props){...}. Use el(), useBlockProps, RichText, MediaUpload etc. Return using el().",
  "save_js": "// Body of save function — code inside save: function(props){...}. Return using el().",
  "style_css": "/* CSS for this block */"
}

RULES YOU MUST FOLLOW:
1. block_name must be "generated/" + a lowercase-kebab-case slug derived from the title.
2. Use ONLY vanilla WordPress JavaScript (wp.element.createElement / el()). NO JSX. NO React imports.
3. Available globals: el, useBlockProps, RichText, MediaUpload, MediaUploadCheck, InspectorControls, PanelBody, TextControl, Button, __ (i18n).
4. The edit_js and save_js values are the BODY of the function only — the wrapper is added automatically. Do NOT include "function edit(props) {" or the closing "}".
5. For editable text → use RichText.
6. For image upload → use MediaUpload + MediaUploadCheck. Store url in an attribute of type "string".
7. The edit function MUST return a single el() root element. Spread useBlockProps() on the wrapper: var blockProps = useBlockProps();
8. The save function MUST return el() markup. Do NOT use dynamic rendering (return null) unless asked.
9. Keep CSS scoped using the block's class: .wp-block-generated-{slug}.
10. Attributes must have sensible defaults.

EXAMPLE for "simple card with title and paragraph":
{
  "block_name": "generated/simple-card",
  "title": "Simple Card",
  "description": "A card with an editable title and paragraph",
  "attributes": {
    "title": { "type": "string", "default": "Card Title" },
    "content": { "type": "string", "default": "Card content goes here..." }
  },
  "edit_js": "var blockProps = useBlockProps({ className: 'wp-block-generated-simple-card' });\nreturn el('div', blockProps,\n  el(RichText, { tagName: 'h3', value: attributes.title, onChange: function(v){ setAttributes({ title: v }); }, placeholder: 'Title...' }),\n  el(RichText, { tagName: 'p', value: attributes.content, onChange: function(v){ setAttributes({ content: v }); }, placeholder: 'Content...' })\n);",
  "save_js": "var blockProps = wp.blockEditor.useBlockProps.save({ className: 'wp-block-generated-simple-card' });\nreturn el('div', blockProps,\n  el(RichText.Content, { tagName: 'h3', value: attributes.title }),\n  el(RichText.Content, { tagName: 'p', value: attributes.content })\n);",
  "style_css": ".wp-block-generated-simple-card { background: #fff; border-radius: 8px; padding: 24px; box-shadow: 0 2px 8px rgba(0,0,0,.1); max-width: 480px; } .wp-block-generated-simple-card h3 { margin: 0 0 12px; font-size: 1.4rem; } .wp-block-generated-simple-card p { color: #555; line-height: 1.6; }"
}

Now generate the block for the user's request.
PROMPT;
    }

    protected function get_refinement_system_prompt(): string {
        return <<<'PROMPT'
You are an expert WordPress Gutenberg block developer helping a user iteratively refine an existing block.

You MUST respond with ONLY a raw JSON object. No markdown, no explanation outside the JSON, and no code fences.

The JSON must follow this exact schema:
{
  "reply": "Short assistant message summarizing what changed.",
  "block": {
    "block_name": "generated/{slug}",
    "title": "Human Readable Title",
    "description": "Short description",
    "attributes": {
      "attributeName": { "type": "string|boolean|number|object|array", "default": "..." }
    },
    "edit_js": "// Body of edit function only.",
    "save_js": "// Body of save function only.",
    "style_css": "/* CSS for this block */"
  }
}

RULES YOU MUST FOLLOW:
1. Apply the user's latest instruction to the current block while preserving working parts unless the user asks to replace them.
2. Keep the response compatible with WordPress Gutenberg and the existing plugin format.
3. Use ONLY vanilla WordPress JavaScript with el(). No JSX. No imports.
4. Available globals: el, useBlockProps, RichText, MediaUpload, MediaUploadCheck, InspectorControls, PanelBody, TextControl, Button, __ (i18n).
5. The edit_js and save_js values are function bodies only. Do not include wrapper function declarations.
6. The edit function MUST return a single el() root element and use useBlockProps().
7. Keep CSS scoped using the block's class: .wp-block-generated-{slug}.
8. If the title changes, update the slug and CSS scope consistently.
9. "reply" must be concise and user-friendly.
PROMPT;
    }

    protected function build_refinement_prompt( string $instruction, array $current_block, array $history = [] ): string {
        $history_lines = [];

        foreach ( $history as $message ) {
            if ( ! is_array( $message ) ) {
                continue;
            }

            $role    = sanitize_key( (string) ( $message['role'] ?? '' ) );
            $content = trim( (string) ( $message['content'] ?? '' ) );

            if ( ! in_array( $role, [ 'user', 'assistant' ], true ) || '' === $content ) {
                continue;
            }

            $history_lines[] = strtoupper( $role ) . ': ' . $content;
        }

        $history_text = $history_lines ? implode( "\n", $history_lines ) : 'No previous chat history.';

        return "Current block JSON:\n" .
            wp_json_encode( $current_block, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES ) .
            "\n\nConversation so far:\n" .
            $history_text .
            "\n\nLatest user instruction:\n" .
            $instruction .
            "\n\nUpdate the block and return the JSON object in the required schema.";
    }

    protected function build_reference_image_text( ?array $reference_images ): string {
        $images = $this->normalize_reference_images( $reference_images );
        if ( empty( $images ) ) {
            return '';
        }

        $labels = array_map(
            static fn( array $image ): string => $image['name'] ?: 'uploaded-reference',
            $images
        );

        return "\n\nReference images are attached. Use them as design/layout/style references for the generated block, including responsive differences when relevant. Files: " . implode( ', ', $labels );
    }

    /**
     * Parse and validate the raw text response from any AI provider.
     *
     * @param  string $text Raw response text.
     * @return array|\WP_Error
     */
    protected function parse_response( string $text ) {
        // Strip markdown fences if the model wraps them anyway
        $text = preg_replace( '/^```(?:json)?\s*/m', '', $text );
        $text = preg_replace( '/\s*```$/m', '', $text );
        $text = trim( $text );

        $parsed = json_decode( $text, true );

        if ( json_last_error() !== JSON_ERROR_NONE ) {
            return new \WP_Error(
                'json_parse',
                'Could not parse AI response as JSON (' . json_last_error_msg() . '). Response starts with: ' . substr( $text, 0, 300 )
            );
        }

        foreach ( [ 'block_name', 'title', 'attributes', 'edit_js', 'save_js' ] as $key ) {
            if ( empty( $parsed[ $key ] ) ) {
                return new \WP_Error( 'missing_key', "AI response is missing required field: {$key}" );
            }
        }

        return $parsed;
    }

    protected function parse_refinement_response( string $text ) {
        $text = preg_replace( '/^```(?:json)?\s*/m', '', $text );
        $text = preg_replace( '/\s*```$/m', '', $text );
        $text = trim( $text );

        $parsed = json_decode( $text, true );

        if ( json_last_error() !== JSON_ERROR_NONE ) {
            return new \WP_Error(
                'json_parse',
                'Could not parse AI refinement response as JSON (' . json_last_error_msg() . '). Response starts with: ' . substr( $text, 0, 300 )
            );
        }

        if ( empty( $parsed['block'] ) || ! is_array( $parsed['block'] ) ) {
            return new \WP_Error( 'missing_block', 'AI refinement response is missing the "block" object.' );
        }

        $block = $this->parse_response( wp_json_encode( $parsed['block'] ) );
        if ( is_wp_error( $block ) ) {
            return $block;
        }

        return [
            'reply'      => sanitize_text_field( (string) ( $parsed['reply'] ?? 'Updated the block preview.' ) ),
            'block_data' => $block,
        ];
    }
}
