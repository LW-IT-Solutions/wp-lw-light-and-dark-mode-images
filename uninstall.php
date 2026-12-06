<?php
/**
 * Removes the plugin's option and the second featured image references.
 * On multisite this is done for every site. The image files themselves stay in the media library.
 *
 * @package LightDarkModeImages
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

/**
 * Remove the data of the current site.
 */
function ldmi_uninstall_site() {
	delete_option( 'ldmi_settings' );
	delete_post_meta_by_key( '_ldmi_alt_image_id' );
}

if ( is_multisite() ) {
	foreach ( get_sites(
		array(
			'fields' => 'ids',
			'number' => 0,
		)
	) as $ldmi_site_id ) {
		switch_to_blog( $ldmi_site_id );
		ldmi_uninstall_site();
		restore_current_blog();
	}
} else {
	ldmi_uninstall_site();
}
