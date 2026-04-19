<?php
defined( 'ABSPATH' ) || exit;

class GAIG_Provider_Gemini extends GAIG_Provider_Base {

    private const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';

    private function log( string $message, array $context = [] ): void {
        if ( ! defined( 'WP_DEBUG' ) || ! WP_DEBUG ) {
            return;
        }

        $payload = $context ? ' ' . wp_json_encode( $context ) : '';
        error_log( '[GAIG GEMINI] ' . $message . $payload );
    }

    private function complete( array $parts, string $system_prompt ) {
        $api_key = get_option( 'gaig_gemini_api_key', '' );
        $model   = get_option( 'gaig_gemini_model', GAIG_Provider_Factory::get_default_model( 'gemini' ) );

        $this->log( 'Starting completion', [
            'model'         => $model,
            'part_count'    => count( $parts ),
            'has_api_key'   => ! empty( $api_key ),
            'includes_image' => count( array_filter( $parts, static fn( array $part ): bool => isset( $part['inline_data'] ) ) ) > 0,
        ] );

        if ( empty( $api_key ) ) {
            return new \WP_Error( 'no_api_key', 'Gemini API key is not configured. Go to AI Blocks -> Settings.' );
        }

        $endpoint = self::API_BASE . rawurlencode( $model ) . ':generateContent';

        $request_body = [
            'systemInstruction' => [
                'role'  => 'system',
                'parts' => [
                    [ 'text' => $system_prompt ],
                ],
            ],
            'contents' => [
                [
                    'role'  => 'user',
                    'parts' => $parts,
                ],
            ],
            'generationConfig' => [
                'temperature'      => 0.2,
                'responseMimeType' => 'application/json',
                'maxOutputTokens'  => 8192,
                'thinkingConfig'   => [
                    'thinkingBudget' => 0,
                ],
            ],
        ];

        $this->log( 'Dispatching request', [
            'endpoint' => $endpoint,
            'model'    => $model,
        ] );

        $response = wp_remote_post( $endpoint, [
            'timeout' => 60,
            'headers' => [
                'x-goog-api-key' => $api_key,
                'Content-Type'   => 'application/json',
            ],
            'body' => wp_json_encode( $request_body ),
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
            $msg = $data['error']['message'] ?? "Gemini API returned HTTP {$status}";
            return new \WP_Error( 'api_error', $msg );
        }

        $response_parts = $data['candidates'][0]['content']['parts'] ?? [];
        $text           = '';
        foreach ( $response_parts as $part ) {
            if ( isset( $part['text'] ) ) {
                $text .= $part['text'];
            }
        }

        $this->log( 'Extracted response text', [
            'candidate_count'        => isset( $data['candidates'] ) && is_array( $data['candidates'] ) ? count( $data['candidates'] ) : 0,
            'response_parts_count'   => is_array( $response_parts ) ? count( $response_parts ) : 0,
            'text_length'            => strlen( $text ),
            'text_preview'           => substr( preg_replace( '/\s+/', ' ', $text ), 0, 800 ),
            'finish_reason'          => $data['candidates'][0]['finishReason'] ?? '',
            'prompt_feedback_block'  => $data['promptFeedback']['blockReason'] ?? '',
        ] );

        if ( empty( $text ) ) {
            return new \WP_Error( 'empty_response', 'Gemini returned an empty response.' );
        }

        return $text;
    }

    private function build_parts( string $text, ?array $reference_images = null ): array {
        $parts = [
            [ 'text' => $text ],
        ];

        $images = $this->normalize_reference_images( $reference_images );
        if ( empty( $images ) ) {
            return $parts;
        }

        foreach ( $images as $image ) {
            $segments = explode( ',', $image['data_url'], 2 );
            if ( 2 !== count( $segments ) ) {
                continue;
            }

            $base64 = trim( $segments[1] );
            if ( '' === $base64 ) {
                continue;
            }

            $parts[] = [
                'inline_data' => [
                    'mime_type' => $image['mime'] ?: 'image/png',
                    'data'      => $base64,
                ],
            ];
        }

        return $parts;
    }

    public function generate( string $prompt, ?array $reference_images = null ) {
        $text = $this->complete(
            $this->build_parts( "Generate a Gutenberg block for:\n\n" . $prompt . $this->build_reference_image_text( $reference_images ), $reference_images ),
            $this->get_system_prompt()
        );
        if ( is_wp_error( $text ) ) {
            return $text;
        }
        $parsed = $this->parse_response( $text );

        if ( is_wp_error( $parsed ) ) {
            $this->log( 'Parse response failed', [
                'error_code'    => $parsed->get_error_code(),
                'error_message' => $parsed->get_error_message(),
                'text_preview'  => substr( preg_replace( '/\s+/', ' ', $text ), 0, 800 ),
            ] );
            return $parsed;
        }

        $this->log( 'Parse response succeeded', [
            'block_name' => $parsed['block_name'] ?? '',
            'title'      => $parsed['title'] ?? '',
        ] );

        return $parsed;
    }

    public function refine( string $instruction, array $current_block, array $history = [], ?array $reference_images = null ) {
        $text = $this->complete(
            $this->build_parts( $this->build_refinement_prompt( $instruction, $current_block, $history ) . $this->build_reference_image_text( $reference_images ), $reference_images ),
            $this->get_refinement_system_prompt()
        );
        if ( is_wp_error( $text ) ) {
            return $text;
        }
        $parsed = $this->parse_refinement_response( $text );

        if ( is_wp_error( $parsed ) ) {
            $this->log( 'Parse refinement failed', [
                'error_code'    => $parsed->get_error_code(),
                'error_message' => $parsed->get_error_message(),
                'text_preview'  => substr( preg_replace( '/\s+/', ' ', $text ), 0, 800 ),
            ] );
            return $parsed;
        }

        $this->log( 'Parse refinement succeeded', [
            'reply'      => $parsed['reply'] ?? '',
            'block_name' => $parsed['block_data']['block_name'] ?? '',
        ] );

        return $parsed;
    }
}
