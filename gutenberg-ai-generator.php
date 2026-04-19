<?php
/**
 * Plugin Name: Gutenberg AI Block Generator
 * Plugin URI:  https://example.com/gutenberg-ai-generator
 * Description: Generate Gutenberg blocks from natural language prompts — supports Anthropic Claude & OpenAI GPT-4o.
 * Version:     2.0.0
 * Author:      Kastriot Gashi
 * License:     GPL-2.0+
 * Text Domain: gutenberg-ai-generator
 */

defined( 'ABSPATH' ) || exit;

require_once __DIR__ . '/includes/core/class-plugin-config.php';

define( 'GAIG_VERSION',    GAIG_Plugin_Config::VERSION );
define( 'GAIG_PLUGIN_DIR', GAIG_Plugin_Config::plugin_dir() );
define( 'GAIG_PLUGIN_URL', GAIG_Plugin_Config::plugin_url() );
define( 'GAIG_BLOCKS_DIR', GAIG_Plugin_Config::blocks_dir() );

// Core / infrastructure
require_once GAIG_PLUGIN_DIR . 'includes/blocks/class-block-registrar.php';
require_once GAIG_PLUGIN_DIR . 'includes/blocks/class-block-writer.php';
require_once GAIG_PLUGIN_DIR . 'includes/api/class-rest-api.php';
require_once GAIG_PLUGIN_DIR . 'includes/admin/class-admin-page.php';

// AI providers
require_once GAIG_PLUGIN_DIR . 'includes/providers/class-provider-base.php';
require_once GAIG_PLUGIN_DIR . 'includes/providers/class-provider-openai-compatible.php';
require_once GAIG_PLUGIN_DIR . 'includes/providers/class-provider-anthropic.php';
require_once GAIG_PLUGIN_DIR . 'includes/providers/class-provider-openai.php';
require_once GAIG_PLUGIN_DIR . 'includes/providers/class-provider-groq.php';
require_once GAIG_PLUGIN_DIR . 'includes/providers/class-provider-xai.php';
require_once GAIG_PLUGIN_DIR . 'includes/providers/class-provider-together.php';
require_once GAIG_PLUGIN_DIR . 'includes/providers/class-provider-gemini.php';
require_once GAIG_PLUGIN_DIR . 'includes/providers/class-provider-factory.php';

// Boot
add_action( 'init',          [ 'GAIG_Block_Registrar', 'register_all' ] );
add_action( 'rest_api_init', [ 'GAIG_REST_API',        'register_routes' ] );
add_action( 'admin_menu',    [ 'GAIG_Admin_Page',       'add_menu' ] );

// Activation
register_activation_hook( __FILE__, function () {
    GAIG_Plugin_Config::activate();
});
