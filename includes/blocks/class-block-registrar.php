<?php
defined( 'ABSPATH' ) || exit;

class GAIG_Block_Registrar {

    /**
     * Scan the blocks directory and register every block that has a block.json.
     */
    public static function register_all(): void {
        $blocks_dir = GAIG_Plugin_Config::blocks_dir();

        if ( ! is_dir( $blocks_dir ) ) {
            return;
        }

        foreach ( glob( $blocks_dir . '*/block.json' ) as $block_json_path ) {
            $block_dir = dirname( $block_json_path );
            register_block_type( $block_dir );
        }
    }

    /**
     * Return a list of all registered generated blocks (slug → metadata).
     */
    public static function get_all(): array {
        $blocks = [];
        $blocks_dir = GAIG_Plugin_Config::blocks_dir();

        if ( ! is_dir( $blocks_dir ) ) {
            return $blocks;
        }

        foreach ( glob( $blocks_dir . '*/block.json' ) as $path ) {
            $meta = json_decode( file_get_contents( $path ), true );
            if ( $meta ) {
                $slug = basename( dirname( $path ) );
                $blocks[] = [
                    'slug'        => $slug,
                    'name'        => $meta['name']  ?? $slug,
                    'title'       => $meta['title'] ?? $slug,
                    'description' => $meta['description'] ?? '',
                    'created'     => filemtime( $path ),
                ];
            }
        }

        return $blocks;
    }

    /**
     * Return the current style.css contents for a generated block.
     */
    public static function get_css( string $slug ) {
        $slug = sanitize_title( $slug );
        $path = GAIG_Plugin_Config::blocks_dir() . $slug . '/style.css';

        if ( ! file_exists( $path ) ) {
            return new \WP_Error( 'block_css_not_found', 'Block CSS file not found.' );
        }

        $css = file_get_contents( $path );
        if ( $css === false ) {
            return new \WP_Error( 'block_css_read_failed', 'Failed to read block CSS.' );
        }

        return $css;
    }

    /**
     * Update the style.css contents for a generated block.
     */
    public static function update_css( string $slug, string $css ) {
        $slug = sanitize_title( $slug );
        $path = GAIG_Plugin_Config::blocks_dir() . $slug . '/style.css';

        if ( ! file_exists( $path ) ) {
            return new \WP_Error( 'block_css_not_found', 'Block CSS file not found.' );
        }

        $written = file_put_contents( $path, $css );
        if ( $written === false ) {
            return new \WP_Error( 'block_css_write_failed', 'Failed to update block CSS.' );
        }

        return true;
    }

    /**
     * Delete a generated block by slug.
     */
    public static function delete( string $slug ): bool {
        $slug = sanitize_title( $slug );
        $dir  = GAIG_Plugin_Config::blocks_dir() . $slug;

        if ( ! is_dir( $dir ) ) {
            return false;
        }

        // Remove all files then the directory
        array_map( 'unlink', glob( "$dir/*" ) );
        return rmdir( $dir );
    }
}
