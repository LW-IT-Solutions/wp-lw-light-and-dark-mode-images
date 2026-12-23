<?php
/**
 * Front-end output: wraps images in <picture> with a source for the other color scheme.
 *
 * @package LightDarkModeImages
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Builds the <picture> markup for featured images and Image blocks.
 */
class LDMI_Output {

	const META = '_ldmi_alt_image_id';

	/** Hook into WordPress. */
	public static function init() {
		// Late, so post types that other plugins register on init are included.
		add_action( 'init', array( __CLASS__, 'register_meta' ), 99 );
		add_filter( 'post_thumbnail_html', array( __CLASS__, 'featured_image' ), 20, 5 );
		add_filter( 'render_block_core/image', array( __CLASS__, 'image_block' ), 20, 3 );
	}

	/**
	 * Post types that can carry a second featured image: those with featured image support, without attachments.
	 *
	 * @return string[]
	 */
	public static function post_types() {
		return array_values(
			array_filter(
				get_post_types_by_support( 'thumbnail' ),
				function ( $type ) {
					return 'attachment' !== $type && 0 !== strpos( $type, 'attachment:' ) && post_type_exists( $type );
				}
			)
		);
	}

	/**
	 * Keep only IDs of image attachments; anything else is stored as 0.
	 *
	 * @param mixed $value Submitted ID.
	 * @return int
	 */
	public static function sanitize_id( $value ) {
		$id = absint( $value );
		return self::is_image( $id ) ? $id : 0;
	}

	/** Post meta for the second featured image, editable through the REST API. */
	public static function register_meta() {
		foreach ( self::post_types() as $type ) {
			register_post_meta(
				$type,
				self::META,
				array(
					'type'              => 'integer',
					'single'            => true,
					'default'           => 0,
					'show_in_rest'      => true,
					'sanitize_callback' => array( __CLASS__, 'sanitize_id' ),
					'auth_callback'     => function ( $allowed, $meta_key, $post_id ) {
						return current_user_can( 'edit_post', $post_id );
					},
				)
			);
		}
	}

	/**
	 * Media query under which the second image applies.
	 *
	 * @return string
	 */
	public static function media_query() {
		return '(prefers-color-scheme: ' . LDMI_Settings::alt_scheme() . ')';
	}

	/**
	 * Whether an ID points to an image attachment.
	 *
	 * @param int $id Attachment ID.
	 * @return bool
	 */
	public static function is_image( $id ) {
		return $id > 0 && wp_attachment_is_image( $id );
	}

	/**
	 * The <source> element for the second image.
	 *
	 * @param int    $id    Attachment ID of the second image.
	 * @param string|int[] $size Image size name or [width, height].
	 * @param string $sizes Value of the sizes attribute of the regular image, if any.
	 * @return string Empty if the attachment cannot be used.
	 */
	public static function source_tag( $id, $size, $sizes = '' ) {
		if ( ! is_string( $size ) && ! ( is_array( $size ) && 2 === count( $size ) ) ) {
			$size = 'full';
		}
		$src = wp_get_attachment_image_src( $id, $size );
		if ( ! $src ) {
			return '';
		}
		$srcset = wp_get_attachment_image_srcset( $id, $size );
		if ( ! $srcset ) {
			$srcset = $src[0];
		}
		if ( '' === $sizes ) {
			$sizes = (string) wp_get_attachment_image_sizes( $id, $size );
		}
		return sprintf(
			'<source data-ldmi-media="%1$s" media="%1$s" srcset="%2$s"%3$s%4$s>',
			esc_attr( self::media_query() ),
			esc_attr( $srcset ),
			'' !== $sizes ? ' sizes="' . esc_attr( $sizes ) . '"' : '',
			// Without a known size (SVG files) no attributes: a width of 0 would make the image invisible.
			$src[1] && $src[2] ? sprintf( ' width="%1$d" height="%2$d"', (int) $src[1], (int) $src[2] ) : ''
		);
	}

	/**
	 * Put the first <img> of an HTML fragment into a <picture> with the given source. When another plugin has
	 * already wrapped the image in a <picture> (for example for WebP), the source is added as its first child, so
	 * it is checked before the other sources.
	 *
	 * @param string $html   Markup with one image.
	 * @param string $source The <source> element.
	 * @param string $style  Inline style of a new <picture>. The default takes the element out of the layout, so
	 *                       heights and cropping set by themes and blocks apply to the image as without it.
	 * @return string
	 */
	public static function wrap( $html, $source, $style = 'display:contents' ) {
		if ( '' === $source || false !== strpos( $html, 'data-ldmi-media=' ) ) {
			return $html;
		}
		$pictures = preg_match_all( '/<picture\b[^>]*>/i', $html, $open );
		if ( $pictures ) {
			// Only the simple case: exactly one <picture> that holds the image. Anything else stays unchanged.
			if ( 1 !== $pictures || ! preg_match( '/<picture\b[^>]*>(?:(?!<\/picture>).)*<img\b/is', $html ) ) {
				return $html;
			}
			$pos  = stripos( $html, $open[0][0] ) + strlen( $open[0][0] );
			$html = substr( $html, 0, $pos ) . $source . substr( $html, $pos );
			self::toggle_script();
			return $html;
		}
		$count = 0;
		$out   = (string) preg_replace_callback(
			'/<img\b[^>]*>/i',
			function ( $m ) use ( $source, $style ) {
				return '<picture class="ldmi-picture"' . ( '' !== $style ? ' style="' . esc_attr( $style ) . '"' : '' ) . '>' . $source . $m[0] . '</picture>';
			},
			$html,
			1,
			$count
		);
		if ( $count ) {
			self::toggle_script();
		}
		return $out;
	}

	/**
	 * Read the sizes attribute of the first <img>.
	 *
	 * @param string $html Markup.
	 * @return string
	 */
	private static function img_sizes( $html ) {
		if ( preg_match( '/<img\b[^>]*\ssizes=("|\')([^"\']*)\1/i', $html, $m ) ) {
			return html_entity_decode( $m[2], ENT_QUOTES );
		}
		return '';
	}

	/**
	 * Featured image.
	 *
	 * @param string       $html         Markup.
	 * @param int          $post_id      Post ID.
	 * @param int          $thumbnail_id Attachment ID of the regular image.
	 * @param string|int[] $size         Requested size.
	 * @return string
	 */
	public static function featured_image( $html, $post_id, $thumbnail_id, $size ) {
		if ( '' === $html ) {
			return $html;
		}
		$alt = (int) get_post_meta( $post_id, self::META, true );
		if ( ! self::is_image( $alt ) || $alt === (int) $thumbnail_id ) {
			return $html;
		}
		if ( is_array( $size ) ) {
			$size = 2 === count( $size ) ? array_map( 'intval', array_values( $size ) ) : 'post-thumbnail';
		} elseif ( ! is_string( $size ) || '' === $size ) {
			$size = 'post-thumbnail';
		}
		return self::wrap( $html, self::source_tag( $alt, $size, self::img_sizes( $html ) ) );
	}

	/**
	 * Image block.
	 *
	 * @param string        $content  Rendered block.
	 * @param array         $block    Parsed block.
	 * @param WP_Block|null $instance Block instance; its context tells whether a gallery crops its images.
	 * @return string
	 */
	public static function image_block( $content, $block, $instance = null ) {
		$attrs = isset( $block['attrs'] ) && is_array( $block['attrs'] ) ? $block['attrs'] : array();
		$alt   = isset( $attrs['ldmiAltId'] ) ? (int) $attrs['ldmiAltId'] : 0;
		$id    = isset( $attrs['id'] ) ? (int) $attrs['id'] : 0;
		if ( ! self::is_image( $alt ) || $alt === $id ) {
			return $content;
		}
		$size  = isset( $attrs['sizeSlug'] ) && is_string( $attrs['sizeSlug'] ) ? $attrs['sizeSlug'] : 'full';
		$style = 'display:contents';
		if ( false !== strpos( $content, 'wp-lightbox-container' ) ) {
			// Older WordPress versions place the enlarge button by the size of the image's parent element, so the
			// <picture> needs a box: the one WordPress gives a link around the image in a cropped gallery.
			$cropped = $instance instanceof WP_Block && ! empty( $instance->context['imageCrop'] );
			$style   = $cropped ? 'display:flex;flex-direction:column;flex:1 0 0%;height:100%' : '';
		}
		return self::wrap( $content, self::source_tag( $alt, $size, self::img_sizes( $content ) ), $style );
	}

	/**
	 * Small script that follows a theme's own light/dark switch. Added to the footer of a front-end page
	 * only when selectors are set and the page contains at least one image with a second version.
	 */
	public static function toggle_script() {
		if ( is_admin() || wp_script_is( 'ldmi-toggle', 'enqueued' ) ) {
			return;
		}
		$s = LDMI_Settings::get();
		if ( '' === $s['dark_selector'] && '' === $s['light_selector'] ) {
			return;
		}
		wp_enqueue_script( 'ldmi-toggle', plugins_url( 'assets/toggle.js', LDMI_FILE ), array(), LDMI_VERSION, array( 'in_footer' => true ) );
		wp_localize_script(
			'ldmi-toggle',
			'LDMI',
			array(
				'alt'   => LDMI_Settings::alt_scheme(),
				'dark'  => $s['dark_selector'],
				'light' => $s['light_selector'],
			)
		);
	}
}
