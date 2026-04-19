<?php
defined( 'ABSPATH' ) || exit;

class GAIG_Provider_Groq extends GAIG_Provider_OpenAI_Compatible {

    protected function provider_key(): string {
        return 'groq';
    }

    protected function api_url(): string {
        return 'https://api.groq.com/openai/v1/chat/completions';
    }
}
