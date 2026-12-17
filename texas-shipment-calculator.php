<?php
/**
 * Plugin Name: Texas Instant Shipment Calculator
 * Description: Configurable Texas delivery quote calculator and delivery-request manager.
 * Version: 1.2.0
 * Requires at least: 6.4
 * Requires PHP: 8.1
 * Author: Muhammad Wasif
 * Text Domain: texas-shipment-calculator
 */
defined('ABSPATH') || exit;
define('TSC_VERSION', '1.2.0');
define('TSC_FILE', __FILE__);
define('TSC_PATH', plugin_dir_path(__FILE__));
define('TSC_URL', plugin_dir_url(__FILE__));
foreach (array('class-tsc-database.php','class-tsc-calculator.php','class-tsc-frontend.php','class-tsc-request-handler.php','class-tsc-admin.php') as $file) require_once TSC_PATH . 'includes/' . $file;
register_activation_hook(__FILE__, array('TSC_Database', 'activate'));
add_action('plugins_loaded', static function () { TSC_Database::maybe_upgrade(); new TSC_Frontend(); new TSC_Request_Handler(); if (is_admin()) new TSC_Admin(); });
