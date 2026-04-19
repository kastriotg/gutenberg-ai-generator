<?php
defined( 'ABSPATH' ) || exit;

class GAIG_Block_Writer {

    /**
     * Write all block files for a given slug.
     *
     * @param string $slug       Sanitized block slug (e.g. "hero-header")
     * @param array  $block_data {
     *   'block_name'  => string,   // e.g. "generated/hero-header"
     *   'title'       => string,
     *   'description' => string,
     *   'attributes'  => array,
     *   'edit_js'     => string,   // full ES5/ESNext JS (no JSX – uses wp.element.createElement)
     *   'save_js'     => string,
     *   'style_css'   => string,
     * }
     * @return true|\WP_Error
     */
    public static function write( string $slug, array $block_data ) {
        $slug = sanitize_title( $slug );
        $dir  = GAIG_Plugin_Config::blocks_dir() . $slug . '/';

        if ( ! wp_mkdir_p( $dir ) ) {
            return new \WP_Error( 'mkdir_failed', "Could not create directory: {$dir}" );
        }

        // --- block.json ---
        $block_json = [
            '$schema'     => 'https://schemas.wp.org/trunk/block.json',
            'apiVersion'  => 3,
            'name'        => $block_data['block_name'],
            'version'     => '1.0.0',
            'title'       => $block_data['title'],
            'category'    => 'media',
            'description' => $block_data['description'] ?? '',
            'attributes'  => $block_data['attributes'] ?? [],
            'supports'    => [ 'html' => false ],
            'editorScript' => 'file:./index.js',
            'style'        => 'file:./style.css',
        ];

        file_put_contents( $dir . 'block.json', wp_json_encode( $block_json, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES ) );

        // --- index.js (edit + save + registerBlockType) ---
        $index_js = self::build_index_js( $block_data );
        file_put_contents( $dir . 'index.js', $index_js );

        // --- index.asset.php (script dependencies for editorScript) ---
        $asset_php = self::build_index_asset_php();
        file_put_contents( $dir . 'index.asset.php', $asset_php );

        // --- style.css ---
        file_put_contents( $dir . 'style.css', $block_data['style_css'] ?? '' );

        return true;
    }

    // -----------------------------------------------------------------------

    private static function build_index_js( array $d ): string {
        $block_name  = esc_js( $d['block_name'] );
        $title       = esc_js( $d['title'] );
        $description = esc_js( $d['description'] ?? '' );
        $category    = esc_js( $d['category'] ?? 'media' );
        $attributes  = wp_json_encode( $d['attributes'] ?? [] );
        $edit_fn     = $d['edit_js'];
        $save_fn     = $d['save_js'];

        return <<<JS
(function() {
    var registerBlockType = wp.blocks.registerBlockType;
    var el                = wp.element.createElement;
    var __                = wp.i18n.__;
    var useBlockProps     = wp.blockEditor.useBlockProps;
    var RichText          = wp.blockEditor.RichText;
    var MediaUpload       = wp.blockEditor.MediaUpload;
    var MediaUploadCheck  = wp.blockEditor.MediaUploadCheck;
    var InspectorControls = wp.blockEditor.InspectorControls;
    var PanelBody         = wp.components.PanelBody;
    var TextControl       = wp.components.TextControl;
    var Button            = wp.components.Button;

    registerBlockType('{$block_name}', {
        title:       '{$title}',
        category:    '{$category}',
        description: '{$description}',
        attributes:  {$attributes},

        edit: function(props) {
            var attributes = props.attributes;
            var setAttributes = props.setAttributes;
{$edit_fn}
        },

        save: function(props) {
            var attributes = props.attributes;
{$save_fn}
        }
    });
})();
JS;
    }

    private static function build_index_asset_php(): string {
        return <<<PHP
<?php
return array(
    'dependencies' => array(
        'wp-blocks',
        'wp-element',
        'wp-i18n',
        'wp-block-editor',
        'wp-components',
    ),
    'version' => '1.0.0',
);
PHP;
    }
}
