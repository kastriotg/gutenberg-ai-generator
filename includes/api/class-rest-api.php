<?php
defined( 'ABSPATH' ) || exit;

class GAIG_REST_API {

    private const NAMESPACE = 'block-gen/v1';

    private static function log( string $message, array $context = [] ): void {
        if ( ! defined( 'WP_DEBUG' ) || ! WP_DEBUG ) {
            return;
        }

        $payload = $context ? ' ' . wp_json_encode( $context ) : '';
        error_log( '[GAIG REST] ' . $message . $payload );
    }

    public static function register_routes(): void {
        register_rest_route( self::NAMESPACE, '/generate', [
            'methods'             => 'POST',
            'callback'            => [ __CLASS__, 'handle_generate' ],
            'permission_callback' => [ __CLASS__, 'check_permission' ],
            'args'                => [
                'prompt'          => [ 'required' => true,  'type' => 'string', 'sanitize_callback' => 'sanitize_textarea_field', 'validate_callback' => fn($v) => strlen(trim($v)) >= 10 ],
                'provider'        => [ 'required' => false, 'type' => 'string', 'default' => '', 'sanitize_callback' => 'sanitize_key', 'validate_callback' => fn($v) => empty($v) || GAIG_Provider_Factory::is_valid($v) ],
                'reference_image' => [ 'required' => false, 'type' => 'array' ],
                'reference_images' => [ 'required' => false, 'type' => 'array' ],
            ],
        ]);

        register_rest_route( self::NAMESPACE, '/save', [
            'methods'             => 'POST',
            'callback'            => [ __CLASS__, 'handle_save' ],
            'permission_callback' => [ __CLASS__, 'check_permission' ],
        ]);

        register_rest_route( self::NAMESPACE, '/refine', [
            'methods'             => 'POST',
            'callback'            => [ __CLASS__, 'handle_refine' ],
            'permission_callback' => [ __CLASS__, 'check_permission' ],
            'args'                => [
                'message'         => [ 'required' => true, 'type' => 'string', 'sanitize_callback' => 'sanitize_textarea_field', 'validate_callback' => fn($v) => strlen(trim($v)) >= 2 ],
                'provider'        => [ 'required' => false, 'type' => 'string', 'default' => '', 'sanitize_callback' => 'sanitize_key', 'validate_callback' => fn($v) => empty($v) || GAIG_Provider_Factory::is_valid($v) ],
                'block_data'      => [ 'required' => true, 'type' => 'array' ],
                'history'         => [ 'required' => false, 'type' => 'array', 'default' => [] ],
                'reference_image' => [ 'required' => false, 'type' => 'array' ],
                'reference_images' => [ 'required' => false, 'type' => 'array' ],
            ],
        ]);

        register_rest_route( self::NAMESPACE, '/blocks', [
            'methods'             => 'GET',
            'callback'            => [ __CLASS__, 'handle_list' ],
            'permission_callback' => [ __CLASS__, 'check_permission' ],
        ]);

        register_rest_route( self::NAMESPACE, '/blocks/(?P<slug>[a-z0-9\-]+)', [
            'methods'             => 'DELETE',
            'callback'            => [ __CLASS__, 'handle_delete' ],
            'permission_callback' => [ __CLASS__, 'check_permission' ],
        ]);

        register_rest_route( self::NAMESPACE, '/blocks/(?P<slug>[a-z0-9\-]+)/css', [
            'methods'             => 'GET',
            'callback'            => [ __CLASS__, 'handle_get_block_css' ],
            'permission_callback' => [ __CLASS__, 'check_permission' ],
        ]);

        register_rest_route( self::NAMESPACE, '/blocks/(?P<slug>[a-z0-9\-]+)/css', [
            'methods'             => 'POST',
            'callback'            => [ __CLASS__, 'handle_update_block_css' ],
            'permission_callback' => [ __CLASS__, 'check_permission' ],
        ]);

        register_rest_route( self::NAMESPACE, '/settings', [
            'methods'             => 'POST',
            'callback'            => [ __CLASS__, 'handle_save_settings' ],
            'permission_callback' => [ __CLASS__, 'check_permission' ],
        ]);

        register_rest_route( self::NAMESPACE, '/settings', [
            'methods'             => 'GET',
            'callback'            => [ __CLASS__, 'handle_get_settings' ],
            'permission_callback' => [ __CLASS__, 'check_permission' ],
        ]);
    }

    public static function handle_generate( \WP_REST_Request $request ) {
        $prompt       = $request->get_param( 'prompt' );
        $provider_key = $request->get_param( 'provider' ) ?: '';
        $reference_images = $request->get_param( 'reference_images' );
        if ( ! is_array( $reference_images ) ) {
            $legacy_image = $request->get_param( 'reference_image' );
            $reference_images = is_array( $legacy_image ) ? [ $legacy_image ] : [];
        }
        $resolved_key = $provider_key ?: get_option( 'gaig_active_provider', 'anthropic' );

        self::log( 'Incoming generate request', [
            'requested_provider' => $provider_key ?: '(default)',
            'resolved_provider'  => $resolved_key,
            'prompt_length'      => is_string( $prompt ) ? strlen( $prompt ) : 0,
            'reference_image_count' => is_array( $reference_images ) ? count( $reference_images ) : 0,
        ] );

        $provider = GAIG_Provider_Factory::make( $provider_key );
        if ( is_wp_error( $provider ) ) {
            self::log( 'Provider resolution failed', [
                'error_code'    => $provider->get_error_code(),
                'error_message' => $provider->get_error_message(),
            ] );
            $provider->add_data( [ 'status' => 400 ], 'unknown_provider' );
            return $provider;
        }

        $result = $provider->generate( $prompt, is_array( $reference_images ) ? $reference_images : null );
        if ( is_wp_error( $result ) ) {
            self::log( 'Generate request failed', [
                'provider'      => $resolved_key,
                'error_code'    => $result->get_error_code(),
                'error_message' => $result->get_error_message(),
            ] );
            $result->add_data( [ 'status' => 422 ], $result->get_error_code() );
            return $result;
        }

        self::log( 'Generate request succeeded', [
            'provider'   => $resolved_key,
            'block_name' => $result['block_name'] ?? '',
            'title'      => $result['title'] ?? '',
        ] );

        $result['_provider'] = $provider_key ?: get_option( 'gaig_active_provider', 'anthropic' );
        return new \WP_REST_Response( [ 'success' => true, 'block_data' => $result ], 200 );
    }

    public static function handle_save( \WP_REST_Request $request ) {
        $block_data = $request->get_param( 'block_data' );
        if ( empty( $block_data ) || ! is_array( $block_data ) ) {
            return new \WP_Error( 'missing_block_data', 'block_data is required.', [ 'status' => 400 ] );
        }

        $slug = sanitize_title( str_replace( 'generated/', '', $block_data['block_name'] ?? '' ) );
        if ( empty( $slug ) ) {
            return new \WP_Error( 'missing_block_slug', 'Could not determine block slug.', [ 'status' => 400 ] );
        }

        $result = GAIG_Block_Writer::write( $slug, $block_data );
        if ( is_wp_error( $result ) ) {
            $result->add_data( [ 'status' => 500 ], $result->get_error_code() );
            return $result;
        }

        return new \WP_REST_Response( [ 'success' => true, 'slug' => $slug ], 201 );
    }

    public static function handle_refine( \WP_REST_Request $request ) {
        $instruction  = $request->get_param( 'message' );
        $block_data   = $request->get_param( 'block_data' );
        $history      = $request->get_param( 'history' ) ?: [];
        $reference_images = $request->get_param( 'reference_images' );
        if ( ! is_array( $reference_images ) ) {
            $legacy_image = $request->get_param( 'reference_image' );
            $reference_images = is_array( $legacy_image ) ? [ $legacy_image ] : [];
        }
        $provider_key = $request->get_param( 'provider' ) ?: '';
        $resolved_key = $provider_key ?: get_option( 'gaig_active_provider', 'anthropic' );

        if ( empty( $block_data ) || ! is_array( $block_data ) ) {
            return new \WP_Error( 'missing_block_data', 'block_data is required.', [ 'status' => 400 ] );
        }

        self::log( 'Incoming refine request', [
            'requested_provider' => $provider_key ?: '(default)',
            'resolved_provider'  => $resolved_key,
            'message_length'     => is_string( $instruction ) ? strlen( $instruction ) : 0,
            'reference_image_count' => is_array( $reference_images ) ? count( $reference_images ) : 0,
        ] );

        $provider = GAIG_Provider_Factory::make( $provider_key );
        if ( is_wp_error( $provider ) ) {
            self::log( 'Provider resolution failed during refine', [
                'error_code'    => $provider->get_error_code(),
                'error_message' => $provider->get_error_message(),
            ] );
            $provider->add_data( [ 'status' => 400 ], 'unknown_provider' );
            return $provider;
        }

        $result = $provider->refine( $instruction, $block_data, is_array( $history ) ? $history : [], is_array( $reference_images ) ? $reference_images : null );
        if ( is_wp_error( $result ) ) {
            self::log( 'Refine request failed', [
                'provider'      => $resolved_key,
                'error_code'    => $result->get_error_code(),
                'error_message' => $result->get_error_message(),
            ] );
            $result->add_data( [ 'status' => 422 ], $result->get_error_code() );
            return $result;
        }

        $result['block_data']['_provider'] = $resolved_key;

        return new \WP_REST_Response( [
            'success'    => true,
            'reply'      => $result['reply'] ?? 'Updated the block preview.',
            'block_data' => $result['block_data'],
        ], 200 );
    }

    public static function handle_list(): \WP_REST_Response {
        return new \WP_REST_Response( GAIG_Block_Registrar::get_all(), 200 );
    }

    public static function handle_delete( \WP_REST_Request $request ) {
        $result = GAIG_Block_Registrar::delete( $request->get_param( 'slug' ) );
        return $result
            ? new \WP_REST_Response( [ 'success' => true ], 200 )
            : new \WP_Error( 'block_not_found', 'Block not found.', [ 'status' => 404 ] );
    }

    public static function handle_get_block_css( \WP_REST_Request $request ) {
        $slug = $request->get_param( 'slug' );
        $css  = GAIG_Block_Registrar::get_css( $slug );

        if ( is_wp_error( $css ) ) {
            $css->add_data( [ 'status' => 404 ], $css->get_error_code() );
            return $css;
        }

        return new \WP_REST_Response( [
            'slug' => sanitize_title( $slug ),
            'css'  => $css,
        ], 200 );
    }

    public static function handle_update_block_css( \WP_REST_Request $request ) {
        $slug = $request->get_param( 'slug' );
        $css  = $request->get_param( 'css' );

        if ( ! is_string( $css ) ) {
            return new \WP_Error( 'missing_css', 'CSS content is required.', [ 'status' => 400 ] );
        }

        $result = GAIG_Block_Registrar::update_css( $slug, $css );
        if ( is_wp_error( $result ) ) {
            $result->add_data( [ 'status' => 500 ], $result->get_error_code() );
            return $result;
        }

        return new \WP_REST_Response( [
            'success' => true,
            'slug'    => sanitize_title( $slug ),
        ], 200 );
    }

    public static function handle_save_settings( \WP_REST_Request $request ): \WP_REST_Response {
        $params = $request->get_json_params();
        $prv    = sanitize_key( $request->get_param( 'active_provider' ) ?? '' );

        foreach ( array_keys( GAIG_Provider_Factory::PROVIDERS ) as $provider_key ) {
            $api_key_field = $provider_key . '_api_key';
            $model_field   = $provider_key . '_model';

            if ( is_array( $params ) && array_key_exists( $api_key_field, $params ) ) {
                update_option( 'gaig_' . $api_key_field, sanitize_text_field( (string) $params[ $api_key_field ] ) );
            }

            if ( is_array( $params ) && array_key_exists( $model_field, $params ) ) {
                update_option( 'gaig_' . $model_field, sanitize_text_field( (string) $params[ $model_field ] ) );
            }
        }

        if ( GAIG_Provider_Factory::is_valid( $prv ) ) update_option( 'gaig_active_provider', $prv );

        return new \WP_REST_Response( [ 'success' => true ], 200 );
    }

    public static function handle_get_settings(): \WP_REST_Response {
        $mask = fn($k) => $k ? substr($k,0,7).str_repeat('*', max(0,strlen($k)-7)) : '';
        $providers = [];

        foreach ( GAIG_Provider_Factory::PROVIDERS as $provider_key => $provider_meta ) {
            $api_key = get_option( 'gaig_' . $provider_key . '_api_key', '' );
            $providers[ $provider_key ] = [
                'label'      => $provider_meta['label'],
                'model'      => get_option( 'gaig_' . $provider_key . '_model', $provider_meta['default_model'] ),
                'has_key'    => ! empty( $api_key ),
                'masked_key' => $mask( $api_key ),
            ];
        }

        return new \WP_REST_Response([
            'active_provider' => get_option( 'gaig_active_provider', 'anthropic' ),
            'providers'       => $providers,
        ], 200 );
    }

    public static function check_permission(): bool {
        return current_user_can( 'manage_options' );
    }
}
