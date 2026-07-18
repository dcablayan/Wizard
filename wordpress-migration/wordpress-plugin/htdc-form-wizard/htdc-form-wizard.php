<?php
/**
 * Plugin Name: HTDC Form Wizard
 * Description: Hosts the HTDC SPO-010 and SPO-10A preparation wizard through the [htdc_form_wizard] shortcode.
 * Version: 0.1.0
 * Requires at least: 6.4
 * Requires PHP: 7.4
 * Author: HTDC
 */

if (!defined('ABSPATH')) {
    exit;
}

define('HTDC_FORM_WIZARD_VERSION', '0.1.0');

function htdc_form_wizard_shortcode($attributes = array()) {
    $attributes = shortcode_atts(
        array('height' => '900'),
        $attributes,
        'htdc_form_wizard'
    );

    $height = max(650, min(1400, absint($attributes['height'])));
    $entry_file = plugin_dir_path(__FILE__) . 'dist/index.html';

    if (!file_exists($entry_file)) {
        return current_user_can('activate_plugins')
            ? '<p>The HTDC Form Wizard build is missing. Reinstall the complete plugin ZIP.</p>'
            : '<p>The form wizard is temporarily unavailable.</p>';
    }

    wp_enqueue_style(
        'htdc-form-wizard-embed',
        plugins_url('embed.css', __FILE__),
        array(),
        HTDC_FORM_WIZARD_VERSION
    );

    $source = add_query_arg(
        'ver',
        rawurlencode(HTDC_FORM_WIZARD_VERSION),
        plugins_url('dist/index.html', __FILE__)
    );

    return sprintf(
        '<div class="htdc-form-wizard-embed"><iframe src="%1$s" title="HTDC Small Purchase Form Wizard" height="%2$d" loading="eager" allow="clipboard-write" sandbox="allow-downloads allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"></iframe></div>',
        esc_url($source),
        $height
    );
}

add_shortcode('htdc_form_wizard', 'htdc_form_wizard_shortcode');
