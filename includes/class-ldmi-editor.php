<?php
/**
 * Editor integration: Image block setting, document panel and classic meta box.
 *
 * @package LightDarkModeImages
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Lets authors pick the second image.
 */
class LDMI_Editor {

	/** Hook into WordPress. */
	public static function init() {
		add_filter( 'register_block_type_args', array( __CLASS__, 'block_attribute' ), 10, 2 );
		add_action( 'enqueue_block_editor_assets', array( __CLASS__, 'block_editor_assets' ) );
		add_action( 'add_meta_boxes', array( __CLASS__, 'add_meta_box' ) );
		add_action( 'save_post', array( __CLASS__, 'save_meta_box' ), 10, 2 );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'meta_box_assets' ) );
	}

	/**
	 * Register the block attribute on the server, so it survives validation and rendering.
	 *
	 * @param array  $args Block type arguments.
	 * @param string $name Block name.
	 * @return array
	 */
	public static function block_attribute( $args, $name ) {
		if ( 'core/image' === $name ) {
			$args['attributes']              = isset( $args['attributes'] ) && is_array( $args['attributes'] ) ? $args['attributes'] : array();
			$args['attributes']['ldmiAltId'] = array( 'type' => 'number' );
		}
		return $args;
	}

	/**
	 * Labels that depend on the configured color scheme.
	 *
	 * @return array
	 */
	private static function labels() {
		$dark = 'dark' === LDMI_Settings::alt_scheme();
		return array(
			'blockTitle'    => $dark ? __( 'Image for dark mode', 'lw-light-and-dark-mode-images' ) : __( 'Image for light mode', 'lw-light-and-dark-mode-images' ),
			'featuredTitle' => $dark ? __( 'Featured image for dark mode', 'lw-light-and-dark-mode-images' ) : __( 'Featured image for light mode', 'lw-light-and-dark-mode-images' ),
			'help'          => $dark ? __( 'Shown instead of the regular image to visitors in dark mode. Use the same aspect ratio as the regular image.', 'lw-light-and-dark-mode-images' ) : __( 'Shown instead of the regular image to visitors in light mode. Use the same aspect ratio as the regular image.', 'lw-light-and-dark-mode-images' ),
			'choose'        => __( 'Choose image', 'lw-light-and-dark-mode-images' ),
			'replace'       => __( 'Replace image', 'lw-light-and-dark-mode-images' ),
			'remove'        => __( 'Remove', 'lw-light-and-dark-mode-images' ),
			'noPermission'  => __( 'You need permission to upload files to choose an image.', 'lw-light-and-dark-mode-images' ),
			'baseLabel'     => $dark ? __( 'Light mode', 'lw-light-and-dark-mode-images' ) : __( 'Dark mode', 'lw-light-and-dark-mode-images' ),
			'altLabel'      => $dark ? __( 'Dark mode', 'lw-light-and-dark-mode-images' ) : __( 'Light mode', 'lw-light-and-dark-mode-images' ),
			'baseScheme'    => $dark ? 'light' : 'dark',
			'regularImage'  => __( 'Regular image', 'lw-light-and-dark-mode-images' ),
			'secondImage'   => __( 'Second image', 'lw-light-and-dark-mode-images' ),
			'noRegular'     => __( 'No regular image yet', 'lw-light-and-dark-mode-images' ),
			/* translators: 1: size of the regular image, 2: size of the second image, both like "1200 × 675". */
			'ratioWarning'  => __( 'The two images have different aspect ratios (%1$s and %2$s). The second image may look stretched or shift the layout; use the same proportions.', 'lw-light-and-dark-mode-images' ),
			'ratioOk'       => __( 'Same aspect ratio as the regular image.', 'lw-light-and-dark-mode-images' ),
			'wipeLabel'     => __( 'Compare: move the slider to wipe between the two images', 'lw-light-and-dark-mode-images' ),
			/* translators: %d: share of the second image in per cent. */
			'wipeValue'     => __( '%d %% second image', 'lw-light-and-dark-mode-images' ),
			'sameImage'     => __( 'The second image is the same file as the regular image, so visitors see no difference. Choose a different image.', 'lw-light-and-dark-mode-images' ),
			'noFeatured'    => __( 'This post has no featured image yet. The second image is shown once a featured image is set.', 'lw-light-and-dark-mode-images' ),
			'chosen'        => __( 'Second image chosen.', 'lw-light-and-dark-mode-images' ),
			'removed'       => __( 'Second image removed.', 'lw-light-and-dark-mode-images' ),
		);
	}

	/** Script and styles for the block editor (no build step, plain wp.* globals). */
	public static function block_editor_assets() {
		wp_enqueue_style( 'ldmi-editor', plugins_url( 'assets/editor.css', LDMI_FILE ), array(), LDMI_VERSION );
		wp_enqueue_script(
			'ldmi-editor',
			plugins_url( 'assets/editor.js', LDMI_FILE ),
			array( 'wp-a11y', 'wp-block-editor', 'wp-components', 'wp-compose', 'wp-core-data', 'wp-data', 'wp-element', 'wp-hooks', 'wp-plugins' ),
			LDMI_VERSION,
			true
		);
		wp_localize_script(
			'ldmi-editor',
			'LDMI_EDITOR',
			array_merge(
				self::labels(),
				array(
					'metaKey'    => LDMI_Output::META,
					'postTypes'  => LDMI_Output::post_types(),
					'contentTab' => is_wp_version_compatible( '7.1' ),
				)
			)
		);
	}

	/**
	 * Meta box for the classic editor. The block editor uses the document panel from editor.js instead, except for
	 * post types without custom fields: their meta is not in the REST API, so the meta box is shown there as well.
	 *
	 * @param string $post_type Current post type.
	 */
	public static function add_meta_box( $post_type ) {
		if ( ! in_array( $post_type, LDMI_Output::post_types(), true ) ) {
			return;
		}
		$labels = self::labels();
		add_meta_box(
			'ldmi-featured',
			$labels['featuredTitle'],
			array( __CLASS__, 'render_meta_box' ),
			$post_type,
			'side',
			'low',
			array( '__back_compat_meta_box' => post_type_supports( $post_type, 'custom-fields' ) )
		);
	}

	/**
	 * Meta box content.
	 *
	 * @param WP_Post $post Current post.
	 */
	public static function render_meta_box( $post ) {
		$labels = self::labels();
		$id     = (int) get_post_meta( $post->ID, LDMI_Output::META, true );
		wp_nonce_field( 'ldmi_save', 'ldmi_nonce' );
		$regular = (int) get_post_thumbnail_id( $post );
		$dims    = function ( $image ) {
			$meta = $image ? wp_get_attachment_metadata( $image ) : false;
			return is_array( $meta ) && ! empty( $meta['width'] ) && ! empty( $meta['height'] ) ? array( (int) $meta['width'], (int) $meta['height'] ) : array( 0, 0 );
		};
		$rd      = $dims( $regular );
		$sd      = $dims( LDMI_Output::is_image( $id ) ? $id : 0 );
		echo '<div class="ldmi-box">';
		// Sizes of the original files for the aspect ratio check; the script draws the pair from them.
		printf(
			'<div class="ldmi-pair" data-regular="%1$d" data-regular-src="%2$s" data-regular-w="%3$d" data-regular-h="%4$d" data-second-w="%5$d" data-second-h="%6$d" hidden></div>',
			(int) $regular,
			esc_url( $regular ? (string) wp_get_attachment_image_url( $regular, 'medium' ) : '' ),
			(int) $rd[0],
			(int) $rd[1],
			(int) $sd[0],
			(int) $sd[1]
		);
		printf( '<div class="ldmi-preview is-%s">', esc_attr( LDMI_Settings::alt_scheme() ) );
		if ( LDMI_Output::is_image( $id ) ) {
			echo wp_kses_post( wp_get_attachment_image( $id, 'medium', false, array( 'class' => 'ldmi-preview-image' ) ) );
		}
		echo '</div>';
		printf( '<input type="hidden" name="ldmi_alt_image_id" class="ldmi-id" value="%d">', (int) $id );
		printf( '<button type="button" class="button ldmi-choose">%s</button> ', esc_html( $id ? $labels['replace'] : $labels['choose'] ) );
		if ( $id ) {
			printf( '<button type="button" class="button-link button-link-delete ldmi-remove">%s</button>', esc_html( $labels['remove'] ) );
		} else {
			printf( '<button type="button" class="button-link button-link-delete ldmi-remove" hidden>%s</button>', esc_html( $labels['remove'] ) );
		}
		echo '<p class="description">' . esc_html( $labels['help'] ) . '</p>';
		echo '</div>';
	}

	/**
	 * Save the meta box value.
	 *
	 * @param int     $post_id Post ID.
	 * @param WP_Post $post    Post object.
	 */
	public static function save_meta_box( $post_id, $post ) {
		if ( ! isset( $_POST['ldmi_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['ldmi_nonce'] ) ), 'ldmi_save' ) ) {
			return;
		}
		if ( ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) || wp_is_post_revision( $post_id ) || ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}
		if ( ! in_array( $post->post_type, LDMI_Output::post_types(), true ) ) {
			return;
		}
		$id = isset( $_POST['ldmi_alt_image_id'] ) ? absint( wp_unslash( $_POST['ldmi_alt_image_id'] ) ) : 0;
		if ( $id && LDMI_Output::is_image( $id ) ) {
			update_post_meta( $post_id, LDMI_Output::META, $id );
		} else {
			delete_post_meta( $post_id, LDMI_Output::META );
		}
	}

	/**
	 * Media frame for the classic meta box.
	 *
	 * @param string $hook Current screen.
	 */
	public static function meta_box_assets( $hook ) {
		if ( 'post.php' !== $hook && 'post-new.php' !== $hook ) {
			return;
		}
		$screen = get_current_screen();
		if ( ! $screen || ! in_array( $screen->post_type, LDMI_Output::post_types(), true ) ) {
			return;
		}
		// In the block editor the meta box is only used for post types without custom fields.
		if ( $screen->is_block_editor() && post_type_supports( $screen->post_type, 'custom-fields' ) ) {
			return;
		}
		wp_enqueue_media();
		// The preview sits on a background of the scheme it is made for, so a dark image is judged on dark.
		wp_enqueue_style( 'ldmi-metabox-pair', plugins_url( 'assets/metabox.css', LDMI_FILE ), array(), LDMI_VERSION );
		wp_enqueue_script( 'ldmi-metabox', plugins_url( 'assets/metabox.js', LDMI_FILE ), array( 'jquery', 'wp-a11y' ), LDMI_VERSION, true );
		wp_localize_script( 'ldmi-metabox', 'LDMI_BOX', self::labels() );
	}
}
