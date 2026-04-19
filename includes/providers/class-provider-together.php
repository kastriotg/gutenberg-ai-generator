<?php
defined( 'ABSPATH' ) || exit;

class GAIG_Provider_Together extends GAIG_Provider_OpenAI_Compatible {

    protected function provider_key(): string {
        return 'together';
    }

    protected function api_url(): string {
        return 'https://api.together.xyz/v1/chat/completions';
    }
}
