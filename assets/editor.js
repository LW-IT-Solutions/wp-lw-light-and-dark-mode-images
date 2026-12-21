/**
 * LW Light and Dark Mode Images: block editor integration.
 *
 * Adds a panel to the Image block for the second image and a document panel
 * for the second featured image. Plain wp.* globals, no build step.
 */
( function ( wp ) {
	'use strict';
	if ( ! wp || ! wp.element || ! wp.hooks ) {
		return;
	}
	var el = wp.element.createElement;
	var Fragment = wp.element.Fragment;
	var cfg = window.LDMI_EDITOR || {};
	var be = wp.blockEditor;
	var c = wp.components;

	function speak( message ) {
		if ( message && wp.a11y && wp.a11y.speak ) {
			wp.a11y.speak( message );
		}
	}

	// Moon or sun, for the toolbar button: the symbol of the scheme the second image is made for.
	function schemeIcon() {
		var dark = cfg.baseScheme !== 'dark';
		return el(
			'svg',
			{ viewBox: '0 0 24 24', width: 24, height: 24, 'aria-hidden': 'true', focusable: 'false' },
			dark
				? el( 'path', { d: 'M20.2 14.6A8.5 8.5 0 0 1 9.4 3.8a8.5 8.5 0 1 0 10.8 10.8z' } )
				: el(
					'g',
					null,
					el( 'circle', { cx: 12, cy: 12, r: 4.5 } ),
					el( 'path', { d: 'M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', fill: 'none' } )
				)
		);
	}

	function previewUrl( media ) {
		if ( ! media ) {
			return '';
		}
		var sizes = media.media_details && media.media_details.sizes;
		if ( sizes && sizes.medium && sizes.medium.source_url ) {
			return sizes.medium.source_url;
		}
		return media.source_url || '';
	}

	function useMedia( id ) {
		return wp.data.useSelect( function ( select ) {
			// getEntityRecord instead of the getMedia shortcut, which is deprecated since WordPress 6.9.
			return id ? select( 'core' ).getEntityRecord( 'postType', 'attachment', id ) : null;
		}, [ id ] );
	}

	function size( media ) {
		var d = media && media.media_details;
		return d && d.width && d.height ? { w: d.width, h: d.height } : null;
	}

	function Tile( props ) {
		return el(
			'figure',
			{ className: 'ldmi-tile is-' + props.scheme },
			props.url
				? el( 'img', { src: props.url, alt: '' } )
				: el( 'span', { className: 'ldmi-tile-empty' }, props.empty || '' ),
			el( 'figcaption', null, el( 'strong', null, props.mode ), el( 'span', null, props.what ) )
		);
	}

	/*
	 * Wipe: both images on top of each other, a slider reveals the second one from the right.
	 * The native range input works with the arrow keys; each side keeps the background of its scheme.
	 */
	function Wipe( props ) {
		var state = wp.element.useState( 50 );
		var pos = state[ 0 ];
		var setPos = state[ 1 ];
		var id = 'ldmi-wipe-' + props.uid;
		var altScheme = cfg.baseScheme === 'dark' ? 'light' : 'dark';
		return el(
			'div',
			// Always left to right: the slider position and the clip of the two images must agree, also in RTL.
			{ className: 'ldmi-wipe is-base-' + cfg.baseScheme + ' is-alt-' + altScheme, dir: 'ltr', style: { '--ldmi-pos': pos + '%' } },
			el(
				'div',
				{ className: 'ldmi-wipe-stage', 'aria-hidden': 'true' },
				el( 'img', { className: 'ldmi-wipe-a', src: props.a, alt: '' } ),
				el( 'img', { className: 'ldmi-wipe-b', src: props.b, alt: '' } ),
				el( 'span', { className: 'ldmi-wipe-handle' } ),
				el( 'span', { className: 'ldmi-wipe-tag is-a' }, cfg.baseLabel ),
				el( 'span', { className: 'ldmi-wipe-tag is-b' }, cfg.altLabel )
			),
			el( 'label', { className: 'ldmi-wipe-label', htmlFor: id }, cfg.wipeLabel ),
			el( 'input', {
				id: id,
				className: 'ldmi-wipe-range',
				type: 'range',
				min: 0,
				max: 100,
				step: 1,
				value: pos,
				'aria-valuetext': ( cfg.wipeValue || '%d' ).replace( '%d', String( 100 - pos ) ).replace( '%%', '%' ),
				onChange: function ( e ) {
					setPos( parseInt( e.target.value, 10 ) || 0 );
				}
			} )
		);
	}

	var wipeCount = 0;

	function Comparison( props ) {
		var regular = props.regular;
		var second = props.second;
		var a = size( regular );
		var b = size( second );
		var notice = null;
		if ( a && b ) {
			var diff = Math.abs( a.w / a.h - b.w / b.h ) / ( a.w / a.h );
			notice = diff > 0.02
				? el( c.Notice, { status: 'warning', isDismissible: false, className: 'ldmi-ratio' },
					( cfg.ratioWarning || '' ).replace( '%1$s', a.w + ' × ' + a.h ).replace( '%2$s', b.w + ' × ' + b.h ) )
				: el( 'p', { className: 'ldmi-ratio-ok' }, el( 'span', { className: 'dashicons dashicons-yes', 'aria-hidden': 'true' } ), cfg.ratioOk );
		}
		var uid = wp.element.useState( function () {
			wipeCount += 1;
			return wipeCount;
		} )[ 0 ];
		var urlA = previewUrl( regular ) || props.regularUrl || '';
		var urlB = previewUrl( second );
		return el(
			Fragment,
			null,
			urlA && urlB ? el( Wipe, { a: urlA, b: urlB, uid: uid } ) : null,
			el(
				'div',
				{ className: 'ldmi-compare' },
				el( Tile, { scheme: cfg.baseScheme, url: urlA, mode: cfg.baseLabel, what: cfg.regularImage, empty: cfg.noRegular } ),
				el( Tile, { scheme: cfg.baseScheme === 'dark' ? 'light' : 'dark', url: previewUrl( second ), mode: cfg.altLabel, what: cfg.secondImage } )
			),
			notice
		);
	}

	// Set by "Remove": the next render of a chooser moves the keyboard focus to its "Choose image" button.
	// Module-wide, because the sidebar may mount the panel again after the attribute changed.
	var focusChooseNext = false;

	function Chooser( props ) {
		var id = props.id || 0;
		var media = useMedia( id );
		var regular = useMedia( props.regularId || 0 );
		var chooseRef = wp.element.useRef( null );
		wp.element.useEffect( function () {
			if ( focusChooseNext && chooseRef.current && ! id ) {
				focusChooseNext = false;
				chooseRef.current.focus();
			}
		} );
		var same = id && props.regularId && id === props.regularId;
		return el(
			be.MediaUploadCheck,
			{ fallback: el( 'p', null, cfg.noPermission ) },
			el( be.MediaUpload, {
				title: props.title,
				onSelect: function ( m ) {
					props.onChange( m && m.id ? m.id : 0 );
					speak( cfg.chosen );
				},
				allowedTypes: [ 'image' ],
				value: id,
				render: function ( r ) {
					return el(
						'div',
						{ className: 'ldmi-chooser' },
						id ? el( Comparison, { regular: regular, second: media, regularUrl: props.regularUrl } ) : null,
						same ? el( c.Notice, { status: 'warning', isDismissible: false, className: 'ldmi-ratio' }, cfg.sameImage ) : null,
						! props.regularId && ! props.regularUrl && props.noRegularNote ? el( 'p', { className: 'ldmi-note' }, props.noRegularNote ) : null,
						el(
							'div',
							{ className: 'ldmi-actions' },
							el( c.Button, { ref: chooseRef, variant: 'secondary', onClick: r.open, __next40pxDefaultSize: true }, id ? cfg.replace : cfg.choose ),
							id ? el( c.Button, {
								variant: 'link',
								isDestructive: true,
								onClick: function () {
									focusChooseNext = true;
									props.onChange( 0 );
									speak( cfg.removed );
									// Fallback when no render follows in this frame of the sidebar.
									window.setTimeout( function () {
										if ( focusChooseNext ) {
											focusChooseNext = false;
											var b = document.querySelector( '.ldmi-chooser .ldmi-actions .components-button' );
											if ( b ) {
												b.focus();
											}
										}
									}, 100 );
								}
							}, cfg.remove ) : null
						),
						el( 'p', { className: 'components-base-control__help ldmi-help' }, cfg.help )
					);
				}
			} )
		);
	}

	// Image block: attribute and panel.
	wp.hooks.addFilter( 'blocks.registerBlockType', 'ldmi/attribute', function ( settings, name ) {
		if ( name !== 'core/image' ) {
			return settings;
		}
		settings.attributes = Object.assign( {}, settings.attributes, { ldmiAltId: { type: 'number' } } );
		return settings;
	} );

	/*
	 * Open state of the block panel per block. The sidebar can mount the panel again when the attribute changes;
	 * without this, the panel fell shut after "Remove" (initialOpen follows whether a second image is set).
	 */
	var panelOpen = {};

	function ImagePanel( props ) {
		var key = props.clientId;
		var state = wp.element.useState( function () {
			if ( ! Object.prototype.hasOwnProperty.call( panelOpen, key ) ) {
				panelOpen[ key ] = !! props.id;
			}
			return panelOpen[ key ];
		} );
		return el(
			c.PanelBody,
			{
				title: cfg.blockTitle,
				opened: state[ 0 ],
				onToggle: function () {
					panelOpen[ key ] = ! state[ 0 ];
					state[ 1 ]( panelOpen[ key ] );
				}
			},
			props.children
		);
	}

	var withPanel = wp.compose.createHigherOrderComponent( function ( BlockEdit ) {
		return function ( props ) {
			if ( props.name !== 'core/image' ) {
				return el( BlockEdit, props );
			}
			var id = props.attributes.ldmiAltId || 0;
			// Same tree whether selected or not, so the block itself is never mounted again.
			var selected = !! props.isSelected;
			var set = function ( v ) {
				props.setAttributes( { ldmiAltId: v || undefined } );
			};
			return el(
				Fragment,
				null,
				el( BlockEdit, props ),
				// Toolbar button: pressed while the block has a second image, opens the media library.
				selected && props.attributes.url && be.BlockControls && c.ToolbarGroup && c.ToolbarButton ? el(
					be.BlockControls,
					{ group: 'other' },
					el(
						be.MediaUploadCheck,
						null,
						el( be.MediaUpload, {
							title: cfg.blockTitle,
							allowedTypes: [ 'image' ],
							value: id,
							onSelect: function ( m ) {
								set( m && m.id ? m.id : 0 );
								speak( cfg.chosen );
							},
							render: function ( r ) {
								return el(
									c.ToolbarGroup,
									null,
									el( c.ToolbarButton, { icon: schemeIcon(), label: cfg.blockTitle, isPressed: !! id, onClick: r.open } )
								);
							}
						} )
					)
				) : null,
				// WordPress 7.1 and later show a "Content" tab first, next to the regular image; older versions
				// have only the settings tab, where an unknown group would hide the panel.
				selected ? el(
					be.InspectorControls,
					cfg.contentTab ? { group: 'content' } : null,
					el(
						ImagePanel,
						{ clientId: props.clientId, id: id },
						el( Chooser, {
							id: id,
							regularId: props.attributes.id || 0,
							regularUrl: props.attributes.url || '',
							title: cfg.blockTitle,
							onChange: set
						} )
					)
				) : null
			);
		};
	}, 'withLdmiPanel' );
	wp.hooks.addFilter( 'editor.BlockEdit', 'ldmi/panel', withPanel );

	// Document panel for the second featured image.
	var DocPanel = ( wp.editor && wp.editor.PluginDocumentSettingPanel ) || ( wp.editPost && wp.editPost.PluginDocumentSettingPanel );
	if ( DocPanel && wp.plugins && wp.data ) {
		wp.plugins.registerPlugin( 'ldmi-featured', {
			render: function () {
				var state = wp.data.useSelect( function ( select ) {
					var ed = select( 'core/editor' );
					return ed ? { type: ed.getCurrentPostType(), meta: ed.getEditedPostAttribute( 'meta' ), featured: ed.getEditedPostAttribute( 'featured_media' ) } : { type: '', meta: null, featured: 0 };
				}, [] );
				var dispatch = wp.data.useDispatch( 'core/editor' );
				// Without the meta field in the REST API (post type without custom fields) the classic meta box is used.
				if ( ! state.type || ( cfg.postTypes || [] ).indexOf( state.type ) === -1 || ! state.meta || ! Object.prototype.hasOwnProperty.call( state.meta, cfg.metaKey ) ) {
					return null;
				}
				var id = state.meta[ cfg.metaKey ] || 0;
				return el(
					DocPanel,
					{ name: 'ldmi-featured', title: cfg.featuredTitle },
					el( Chooser, {
						id: id,
						regularId: state.featured || 0,
						title: cfg.featuredTitle,
						noRegularNote: cfg.noFeatured,
						onChange: function ( v ) {
							var meta = {};
							meta[ cfg.metaKey ] = v || 0;
							dispatch.editPost( { meta: meta } );
						}
					} )
				);
			}
		} );
	}
}( window.wp ) );
