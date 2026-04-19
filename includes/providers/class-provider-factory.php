<?php
defined( 'ABSPATH' ) || exit;

/**
 * Resolves and returns the correct AI provider instance.
 */
class GAIG_Provider_Factory {

    public const PROVIDERS = [
        'anthropic' => [
            'label'         => 'Claude (Anthropic)',
            'default_model' => 'claude-sonnet-4-20250514',
        ],
        'openai'    => [
            'label'         => 'OpenAI',
            'default_model' => 'gpt-4o',
        ],
        'groq'      => [
            'label'         => 'Groq',
            'default_model' => 'llama-3.3-70b-versatile',
        ],
        'xai'       => [
            'label'         => 'xAI',
            'default_model' => 'grok-4-fast-non-reasoning',
        ],
        'together'  => [
            'label'         => 'Together AI',
            'default_model' => 'meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo',
        ],
        'gemini'    => [
            'label'         => 'Google Gemini',
            'default_model' => 'gemini-2.5-flash',
        ],
    ];

    /**
     * Return a provider instance for the given key.
     * Falls back to the site's active provider setting if $provider_key is empty.
     *
     * @param  string $provider_key  'anthropic' | 'openai'
     * @return GAIG_Provider_Base|\WP_Error
     */
    public static function make( string $provider_key = '' ) {
        if ( empty( $provider_key ) ) {
            $provider_key = get_option( 'gaig_active_provider', 'anthropic' );
        }

        switch ( $provider_key ) {
            case 'anthropic':
                return new GAIG_Provider_Anthropic();

            case 'openai':
                return new GAIG_Provider_OpenAI();

            case 'groq':
                return new GAIG_Provider_Groq();

            case 'xai':
                return new GAIG_Provider_XAI();

            case 'together':
                return new GAIG_Provider_Together();

            case 'gemini':
                return new GAIG_Provider_Gemini();

            default:
                return new \WP_Error(
                    'unknown_provider',
                    "Unknown AI provider: \"{$provider_key}\". Valid options are: " . implode( ', ', array_keys( self::PROVIDERS ) )
                );
        }
    }

    /**
     * Validate that a provider key is known.
     */
    public static function is_valid( string $key ): bool {
        return array_key_exists( $key, self::PROVIDERS );
    }

    public static function get_default_model( string $key ): string {
        return self::PROVIDERS[ $key ]['default_model'] ?? '';
    }
}
