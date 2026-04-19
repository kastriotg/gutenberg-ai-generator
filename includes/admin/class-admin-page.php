<?php
defined( 'ABSPATH' ) || exit;

class GAIG_Admin_Page {

    public static function add_menu(): void {
        add_menu_page(
            __( 'AI Block Generator', 'gutenberg-ai-generator' ),
            __( 'AI Blocks', 'gutenberg-ai-generator' ),
            'manage_options',
            'gaig-generator',
            [ __CLASS__, 'render_page' ],
            'dashicons-superhero',
            58
        );
    }

    public static function render_page(): void {
        // Enqueue our admin app
        wp_enqueue_script(
            'gaig-admin-app',
            GAIG_Plugin_Config::plugin_url() . 'admin/app.js',
            [ 'wp-element', 'wp-components', 'wp-api-fetch', 'wp-i18n' ],
            GAIG_Plugin_Config::VERSION,
            true
        );

        wp_enqueue_style(
            'gaig-admin-style',
            GAIG_Plugin_Config::plugin_url() . 'admin/app.css',
            [ 'wp-components' ],
            GAIG_Plugin_Config::VERSION
        );

        // Pass data to JS
        wp_localize_script( 'gaig-admin-app', 'gaigData', [
            'nonce'       => wp_create_nonce( 'wp_rest' ),
            'apiBase'     => rest_url( 'block-gen/v1' ),
            'pluginUrl'   => GAIG_Plugin_Config::plugin_url(),
        ]);

        echo '<div id="gaig-app"></div>';
    }
}
