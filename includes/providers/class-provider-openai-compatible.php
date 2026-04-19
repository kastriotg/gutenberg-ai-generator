<?php
defined( 'ABSPATH' ) || exit;

abstract class GAIG_Provider_OpenAI_Compatible extends GAIG_Provider_Base {

    abstract protected function provider_key(): string;

    abstract protected function api_url(): string;

    protected function uses_mock_responses(): bool {
        return false;
    }

    protected function mock_responses(): array {
        return [];
    }

    protected function request_body( string $model, string $prompt ): array {
        return [
            'model'       => $model,
            'max_tokens'  => 4096,
            'temperature' => 0.2,
            'messages'    => [
                [ 'role' => 'system', 'content' => $this->get_system_prompt() ],
                [ 'role' => 'user', 'content' => "Generate a Gutenberg block for:\n\n" . $prompt ],
            ],
            'response_format' => [ 'type' => 'json_object' ],
        ];
    }

    protected function build_user_message( string $text, ?array $reference_images = null ) {
        $images = $this->normalize_reference_images( $reference_images );

        if ( empty( $images ) ) {
            return $text;
        }

        $content = [
            [
                'type' => 'text',
                'text' => $text,
            ],
        ];

        foreach ( $images as $image ) {
            $content[] = [
                'type'      => 'image_url',
                'image_url' => [
                    'url' => $image['data_url'],
                ],
            ];
        }

        return $content;
    }

    protected function headers( string $api_key ): array {
        return [
            'Authorization' => 'Bearer ' . $api_key,
            'Content-Type'  => 'application/json',
        ];
    }

    protected function response_text( array $data ): string {
        return $data['choices'][0]['message']['content'] ?? '';
    }

    protected function complete( array $messages, string $system_prompt, ?array $response_format = null ) {
        $provider_key = $this->provider_key();
        $api_key      = get_option( 'gaig_' . $provider_key . '_api_key', '' );
        $model        = get_option( 'gaig_' . $provider_key . '_model', GAIG_Provider_Factory::get_default_model( $provider_key ) );

        $this->log( 'Starting completion', [
            'model'         => $model,
            'message_count' => count( $messages ),
            'has_api_key'   => ! empty( $api_key ),
        ] );

        if ( empty( $api_key ) ) {
            return new \WP_Error( 'no_api_key', ucfirst( $provider_key ) . ' API key is not configured. Go to AI Blocks -> Settings.' );
        }

        $request_body = [
            'model'       => $model,
            'max_tokens'  => 4096,
            'temperature' => 0.2,
            'messages'    => array_merge(
                [ [ 'role' => 'system', 'content' => $system_prompt ] ],
                $messages
            ),
        ];

        if ( $response_format ) {
            $request_body['response_format'] = $response_format;
        }

        $this->log( 'Dispatching request', [
            'endpoint' => $this->api_url(),
            'model'    => $model,
        ] );

        $response = wp_remote_post( $this->api_url(), [
            'timeout' => 60,
            'headers' => $this->headers( $api_key ),
            'body'    => wp_json_encode( $request_body ),
        ] );

        if ( is_wp_error( $response ) ) {
            $this->log( 'Transport error', [
                'error_code'    => $response->get_error_code(),
                'error_message' => $response->get_error_message(),
            ] );
            return $response;
        }

        $status = wp_remote_retrieve_response_code( $response );
        $body   = wp_remote_retrieve_body( $response );
        $data   = json_decode( $body, true );

        $this->log( 'Response received', [
            'status'       => $status,
            'body_preview' => substr( preg_replace( '/\s+/', ' ', $body ), 0, 800 ),
        ] );

        if ( $status !== 200 ) {
            $msg = $data['error']['message'] ?? ucfirst( $provider_key ) . " API returned HTTP {$status}";
            return new \WP_Error( 'api_error', $msg );
        }

        $text = $this->response_text( $data );
        if ( empty( $text ) ) {
            return new \WP_Error( 'empty_response', ucfirst( $provider_key ) . ' returned an empty response.' );
        }

        return $text;
    }

    protected function log( string $message, array $context = [] ): void {
        if ( ! defined( 'WP_DEBUG' ) || ! WP_DEBUG ) {
            return;
        }

        $payload = $context ? ' ' . wp_json_encode( $context ) : '';
        error_log( '[GAIG ' . strtoupper( $this->provider_key() ) . '] ' . $message . $payload );
    }

    public function generate( string $prompt, ?array $reference_images = null ) {
        if ( $this->uses_mock_responses() ) {
            $mock_responses = $this->mock_responses();
            $mock_content   = $mock_responses[ wp_rand( 0, count( $mock_responses ) - 1 ) ];
            return $this->parse_response( $mock_content );
        }

        $text = $this->complete(
            [
                [ 'role' => 'user', 'content' => $this->build_user_message( "Generate a Gutenberg block for:\n\n" . $prompt . $this->build_reference_image_text( $reference_images ), $reference_images ) ],
            ],
            $this->get_system_prompt(),
            [ 'type' => 'json_object' ]
        );
        if ( is_wp_error( $text ) ) {
            return $text;
        }
        return $this->parse_response( $text );
    }

    public function refine( string $instruction, array $current_block, array $history = [], ?array $reference_images = null ) {
        $text = $this->complete(
            [
                [ 'role' => 'user', 'content' => $this->build_user_message( $this->build_refinement_prompt( $instruction, $current_block, $history ) . $this->build_reference_image_text( $reference_images ), $reference_images ) ],
            ],
            $this->get_refinement_system_prompt(),
            [ 'type' => 'json_object' ]
        );

        if ( is_wp_error( $text ) ) {
            return $text;
        }

        return $this->parse_refinement_response( $text );
    }
}
