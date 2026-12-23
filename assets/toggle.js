/**
 * LW Light and Dark Mode Images: follow a theme's own light/dark switch.
 *
 * Without a switch the browser picks the <source> through its media query.
 * When the visitor has chosen a mode on the page, the theme marks it with a
 * class or attribute; this script reads the configured selectors and turns
 * the second image on ("all") or off ("not all"). When neither selector
 * matches, the original media query applies again.
 */
( function () {
	'use strict';
	var cfg = window.LDMI || {};

	function matches( selector ) {
		if ( ! selector ) {
			return false;
		}
		try {
			return document.querySelector( selector ) !== null;
		} catch ( e ) {
			return false;
		}
	}

	function apply() {
		var chosen = matches( cfg.dark ) ? 'dark' : ( matches( cfg.light ) ? 'light' : '' );
		var sources = document.querySelectorAll( 'source[data-ldmi-media]' );
		for ( var i = 0; i < sources.length; i++ ) {
			var media = chosen === '' ? sources[ i ].getAttribute( 'data-ldmi-media' ) : ( chosen === cfg.alt ? 'all' : 'not all' );
			if ( sources[ i ].media !== media ) {
				sources[ i ].media = media;
			}
		}
	}

	var pending = false;
	function schedule() {
		if ( pending ) {
			return;
		}
		pending = true;
		// One pass per burst of mutations. Not requestAnimationFrame: it does
		// not run in background tabs, and the switch must apply there as well.
		window.setTimeout( function () {
			pending = false;
			apply();
		}, 0 );
	}

	apply();
	// A switch can mark any element, not only <html> or <body>: look again after each click or change.
	document.addEventListener( 'click', schedule, true );
	document.addEventListener( 'change', schedule, true );
	if ( window.MutationObserver ) {
		// Any attribute of <html> and <body>: theme switches use many names
		// (class, data-theme, data-bs-theme, data-color-mode …).
		var observer = new MutationObserver( schedule );
		observer.observe( document.documentElement, { attributes: true } );
		if ( document.body ) {
			observer.observe( document.body, { attributes: true } );
		}
		// Content loaded later (infinite scroll, page transitions). A second
		// observer, because observing the same node again replaces its options.
		// It reacts only when an added element brings one of our sources, so
		// pages that change their DOM often do not run apply() each time.
		var content = new MutationObserver( function ( records ) {
			for ( var r = 0; r < records.length; r++ ) {
				var added = records[ r ].addedNodes;
				for ( var n = 0; n < added.length; n++ ) {
					var node = added[ n ];
					if ( node.nodeType === 1 && ( node.matches( 'source[data-ldmi-media]' ) || node.querySelector( 'source[data-ldmi-media]' ) ) ) {
						schedule();
						return;
					}
				}
			}
		} );
		content.observe( document.body || document.documentElement, { childList: true, subtree: true } );
	}
}() );
