<?php
defined( 'ABSPATH' ) || exit;

final class GAIG_Plugin_Config {

    public const VERSION = '2.0.0';

    public const DEFAULTS = [
        'gaig_anthropic_api_key' => '',
        'gaig_openai_api_key'    => '',
        'gaig_groq_api_key'      => '',
        'gaig_xai_api_key'       => '',
        'gaig_together_api_key'  => '',
        'gaig_gemini_api_key'    => '',
        'gaig_anthropic_model'   => 'claude-sonnet-4-20250514',
        'gaig_openai_model'      => 'gpt-4o',
        'gaig_groq_model'        => 'llama-3.3-70b-versatile',
        'gaig_xai_model'         => 'grok-4-fast-non-reasoning',
        'gaig_together_model'    => 'meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo',
        'gaig_gemini_model'      => 'gemini-2.5-flash',
        'gaig_active_provider'   => 'anthropic',
    ];

    public static function plugin_dir(): string {
        return plugin_dir_path( dirname( __DIR__, 2 ) . '/gutenberg-ai-generator.php' );
    }

    public static function plugin_url(): string {
        return plugin_dir_url( dirname( __DIR__, 2 ) . '/gutenberg-ai-generator.php' );
    }

    public static function blocks_dir(): string {
        return self::plugin_dir() . 'generated-blocks/blocks/';
    }

    public static function activate(): void {
        wp_mkdir_p( self::blocks_dir() );

        foreach ( self::DEFAULTS as $option => $value ) {
            add_option( $option, $value );
        }
    }
}
