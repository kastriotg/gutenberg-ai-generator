<?php
defined( 'ABSPATH' ) || exit;

class GAIG_Provider_XAI extends GAIG_Provider_OpenAI_Compatible {

    protected function provider_key(): string {
        return 'xai';
    }

    protected function api_url(): string {
        return 'https://api.x.ai/v1/chat/completions';
    }
}
