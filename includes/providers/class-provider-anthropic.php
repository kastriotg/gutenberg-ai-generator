<?php
defined( 'ABSPATH' ) || exit;

class GAIG_Provider_Anthropic extends GAIG_Provider_Base {

    private const API_URL = 'https://api.anthropic.com/v1/messages';
    private const DEFAULT_MODEL = 'claude-sonnet-4-20250514';

    private function complete( array $messages, string $system_prompt ) {
        $api_key = get_option( 'gaig_anthropic_api_key', '' );
        $model   = get_option( 'gaig_anthropic_model', self::DEFAULT_MODEL );

        if ( empty( $api_key ) ) {
            return new \WP_Error( 'no_api_key', 'Anthropic API key is not configured. Go to AI Blocks -> Settings.' );
        }

        $response = wp_remote_post( self::API_URL, [
            'timeout' => 60,
            'headers' => [
                'x-api-key'         => $api_key,
                'anthropic-version' => '2023-06-01',
                'content-type'      => 'application/json',
            ],
            'body' => wp_json_encode([
                'model'      => $model,
                'max_tokens' => 4096,
                'system'     => $system_prompt,
                'messages'   => $messages,
            ]),
        ] );

        if ( is_wp_error( $response ) ) {
            return $response;
        }

        $status = wp_remote_retrieve_response_code( $response );
        $data   = json_decode( wp_remote_retrieve_body( $response ), true );

        if ( $status !== 200 ) {
            $msg = $data['error']['message'] ?? "Anthropic API returned HTTP {$status}";
            return new \WP_Error( 'api_error', $msg );
        }

        $text = '';
        foreach ( $data['content'] ?? [] as $block ) {
            if ( isset( $block['type'] ) && 'text' === $block['type'] ) {
                $text .= $block['text'] ?? '';
            }
        }

        if ( '' === trim( $text ) ) {
            return new \WP_Error( 'empty_response', 'Anthropic returned an empty response.' );
        }

        return $text;
    }

    private function build_user_content( string $text, ?array $reference_images = null ): array {
        $content = [
            [
                'type' => 'text',
                'text' => $text,
            ],
        ];

        $images = $this->normalize_reference_images( $reference_images );
        if ( empty( $images ) ) {
            return $content;
        }

        foreach ( $images as $image ) {
            $parts = explode( ',', $image['data_url'], 2 );
            if ( 2 !== count( $parts ) ) {
                continue;
            }

            $content[] = [
                'type'   => 'image',
                'source' => [
                    'type'       => 'base64',
                    'media_type' => $image['mime'] ?: 'image/png',
                    'data'       => $parts[1],
                ],
            ];
        }

        return $content;
    }

    public function generate( string $prompt, ?array $reference_images = null ) {
        $text = $this->complete(
            [
                [ 'role' => 'user', 'content' => $this->build_user_content( "Generate a Gutenberg block for:\n\n" . $prompt . $this->build_reference_image_text( $reference_images ), $reference_images ) ],
            ],
            $this->get_system_prompt()
        );
        if ( is_wp_error( $text ) ) {
            return $text;
        }
        return $this->parse_response( $text );
    }

    public function refine( string $instruction, array $current_block, array $history = [], ?array $reference_images = null ) {
        $text = $this->complete(
            [
                [ 'role' => 'user', 'content' => $this->build_user_content( $this->build_refinement_prompt( $instruction, $current_block, $history ) . $this->build_reference_image_text( $reference_images ), $reference_images ) ],
            ],
            $this->get_refinement_system_prompt()
        );
        if ( is_wp_error( $text ) ) {
            return $text;
        }
        return $this->parse_refinement_response( $text );
    }
}
