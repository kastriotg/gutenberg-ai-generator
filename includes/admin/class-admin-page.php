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
        $script_path = GAIG_Plugin_Config::plugin_dir() . 'admin/app.js';
        $style_path  = GAIG_Plugin_Config::plugin_dir() . 'admin/app.css';
        $script_ver  = file_exists( $script_path ) ? (string) filemtime( $script_path ) : GAIG_Plugin_Config::VERSION;
        $style_ver   = file_exists( $style_path ) ? (string) filemtime( $style_path ) : GAIG_Plugin_Config::VERSION;

        // Enqueue our admin app
        wp_enqueue_script(
            'gaig-admin-app',
            GAIG_Plugin_Config::plugin_url() . 'admin/app.js',
            [ 'wp-element', 'wp-components', 'wp-api-fetch', 'wp-i18n' ],
            $script_ver,
            true
        );

        wp_enqueue_style(
            'gaig-admin-style',
            GAIG_Plugin_Config::plugin_url() . 'admin/app.css',
            [ 'wp-components' ],
            $style_ver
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
