<?php
defined('ABSPATH') || exit;
class TSC_Frontend {
 public function __construct(){add_shortcode('texas_shipment_calculator',array($this,'shortcode'));}
 public function shortcode(){wp_enqueue_style('tsc-public',TSC_URL.'public/css/tsc-public.css',array(),TSC_VERSION);wp_enqueue_script('tsc-public',TSC_URL.'public/js/tsc-public.js',array(),TSC_VERSION,true);$locations=TSC_Calculator::locations();$cargo=TSC_Calculator::configs('cargo');$urgencies=TSC_Calculator::configs('urgencies');$services=TSC_Calculator::configs('services');$settings=TSC_Calculator::settings();$holidays=array_values(array_filter((array)get_option('tsc_holidays',array()),fn($h)=>!empty($h['active'])));wp_localize_script('tsc-public','tscData',array('ajax'=>admin_url('admin-ajax.php'),'nonce'=>wp_create_nonce('tsc_public'),'settings'=>$settings,'cargo'=>$cargo,'urgencies'=>$urgencies,'services'=>$services,'vehicles'=>TSC_Calculator::configs('vehicles'),'holidays'=>$holidays,'routes'=>TSC_Calculator::route_matrix()));ob_start();include TSC_PATH.'templates/calculator.php';return ob_get_clean();}
}
