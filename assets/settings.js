/**
 * LW Light and Dark Mode Images: Settings > Media.
 *
 * Keeps the two example screens in step with the chosen base scheme, checks the
 * selector fields in this browser and inserts example selectors on request.
 * Nothing is sent anywhere.
 */
( function () {
	'use strict';
	var t = window.LDMI_SETTINGS || {};

	var still = window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var system = window.matchMedia ? window.matchMedia( '(prefers-color-scheme: dark)' ) : null;
	var preview = 'system';
	var shownBase = t.base || 'light';

	function base() {
		var checked = document.querySelector( '.ldmi-base input:checked' );
		return checked ? checked.value : shownBase;
	}

	/* Changing the base scheme after second images were set swaps the mode in which they are shown: say so. */
	function updateWarning() {
		var set = document.querySelector( '.ldmi-base' );
		var saved = set ? set.getAttribute( 'data-saved' ) : '';
		var now = base();
		document.querySelectorAll( '.ldmi-base-warning' ).forEach( function ( box ) {
			box.hidden = ! ( now !== saved && box.getAttribute( 'data-base' ) === now );
		} );
	}

	function updateDemo() {
		var now = base();
		updateWarning();
		document.querySelectorAll( '.ldmi-demo-screen' ).forEach( function ( screen ) {
			var which = screen.querySelector( '.ldmi-demo-which' );
			if ( which ) {
				which.textContent = screen.getAttribute( 'data-mode' ) === now ? t.regular : t.second;
			}
		} );
		// With a real pair, the regular image moves to the screen of the chosen base scheme.
		var photos = document.querySelectorAll( '.ldmi-demo-image.has-photo img' );
		if ( photos.length === 2 && now !== shownBase ) {
			var a = photos[ 0 ].getAttribute( 'src' );
			photos[ 0 ].setAttribute( 'src', photos[ 1 ].getAttribute( 'src' ) );
			photos[ 1 ].setAttribute( 'src', a );
			shownBase = now;
		}
		updatePreview();
	}

	/* "Preview as": marks the screen a visitor in that mode gets; "This device" follows the system setting live. */
	function updatePreview() {
		var group = document.querySelector( '.ldmi-preview-switch' );
		if ( ! group ) {
			return;
		}
		var mode = 'system' === preview ? ( system && system.matches ? 'dark' : 'light' ) : preview;
		document.querySelectorAll( '.ldmi-demo-screen' ).forEach( function ( screen ) {
			var on = screen.getAttribute( 'data-mode' ) === mode;
			screen.classList.toggle( 'is-active', on );
			screen.classList.toggle( 'is-dimmed', ! on );
		} );
		group.querySelectorAll( '.ldmi-preview-mode' ).forEach( function ( button ) {
			button.setAttribute( 'aria-pressed', button.getAttribute( 'data-mode' ) === preview ? 'true' : 'false' );
		} );
		var status = document.querySelector( '.ldmi-preview-status' );
		if ( status && t.sees && t.sees[ mode ] ) {
			status.textContent = t.sees[ mode ][ mode === base() ? 'regular' : 'second' ] || '';
		}
	}

	( function () {
		var group = document.querySelector( '.ldmi-preview-switch' );
		if ( ! group ) {
			return;
		}
		group.hidden = false;
		group.querySelectorAll( '.ldmi-preview-mode' ).forEach( function ( button ) {
			button.addEventListener( 'click', function () {
				preview = button.getAttribute( 'data-mode' );
				updatePreview();
			} );
		} );
		if ( system ) {
			var onChange = function () {
				if ( 'system' === preview ) {
					updatePreview();
				}
			};
			if ( system.addEventListener ) {
				system.addEventListener( 'change', onChange );
			} else if ( system.addListener ) {
				system.addListener( onChange );
			}
		}
		updatePreview();
	}() );

	/* Coverage rings fill and their numbers count up once. */
	( function () {
		var rings = document.querySelectorAll( '.ldmi-cover-ring' );
		if ( still || ! rings.length || ! window.requestAnimationFrame ) {
			return;
		}
		var ends = Array.prototype.map.call( rings, function ( ring ) {
			var label = ring.querySelector( 'span' );
			var text = label ? label.textContent : '';
			// Keep the format written by the server (for example 50%), only the number counts up.
			return [ ring, parseFloat( ring.style.getPropertyValue( '--ldmi-share' ) ) || 0, label, /\d/.test( text ) && /%/.test( text ), text ];
		} );
		var t0 = window.performance.now();
		function step( now ) {
			var p = Math.min( 1, Math.max( 0, ( now - t0 ) / 800 ) );
			var e = 1 - Math.pow( 1 - p, 3 );
			ends.forEach( function ( x ) {
				x[ 0 ].style.setProperty( '--ldmi-share', ( x[ 1 ] * e ).toFixed( 1 ) + '%' );
				if ( x[ 3 ] ) {
					x[ 2 ].textContent = x[ 4 ].replace( /\d+/, String( Math.round( x[ 1 ] * e ) ) );
				}
			} );
			if ( p < 1 ) {
				window.requestAnimationFrame( step );
			}
		}
		window.requestAnimationFrame( step );
	}() );

	function check( input, message ) {
		var out = document.getElementById( input.id + '_check' );
		if ( ! out ) {
			return;
		}
		var value = input.value.trim();
		var ok = true;
		if ( value ) {
			try {
				document.querySelector( value );
			} catch ( e ) {
				ok = false;
			}
		}
		out.className = 'ldmi-check' + ( message ? ' is-invalid' : ( value ? ( ok ? ' is-valid' : ' is-invalid' ) : '' ) );
		out.textContent = message || ( value ? ( ok ? t.valid : t.invalid ) : '' );
		if ( ok ) {
			input.removeAttribute( 'aria-invalid' );
		} else {
			input.setAttribute( 'aria-invalid', 'true' );
		}
	}

	document.querySelectorAll( '.ldmi-base input' ).forEach( function ( radio ) {
		radio.addEventListener( 'change', updateDemo );
	} );
	updateWarning();

	document.querySelectorAll( '.ldmi-selector' ).forEach( function ( input ) {
		input.addEventListener( 'input', function () {
			check( input );
		} );
		check( input );
	} );

	/*
	 * The two selector rows matter only for themes with their own light/dark switch. While both are empty they
	 * are folded away behind a button; without JavaScript they stay visible.
	 */
	( function () {
		var toggle = document.querySelector( '.ldmi-switch-toggle' );
		var inputs = [ document.getElementById( 'ldmi_dark_selector' ), document.getElementById( 'ldmi_light_selector' ) ];
		if ( ! toggle || ! inputs[ 0 ] || ! inputs[ 1 ] ) {
			return;
		}
		var rows = inputs.map( function ( input ) {
			return input.closest( 'tr' );
		} );
		if ( ! rows[ 0 ] || ! rows[ 1 ] || inputs[ 0 ].value.trim() || inputs[ 1 ].value.trim() || window.location.hash === '#ldmi_dark_selector' ) {
			return;
		}
		var button = toggle.querySelector( 'button' );
		function show( open ) {
			rows.forEach( function ( row ) {
				row.hidden = ! open;
			} );
			button.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
		}
		show( false );
		toggle.hidden = false;
		button.addEventListener( 'click', function () {
			var open = button.getAttribute( 'aria-expanded' ) !== 'true';
			show( open );
			if ( open ) {
				inputs[ 0 ].focus();
			}
		} );
	}() );

	document.querySelectorAll( '.ldmi-examples' ).forEach( function ( box ) {
		box.hidden = false;
	} );
	document.querySelectorAll( '.ldmi-example' ).forEach( function ( button ) {
		var value = button.getAttribute( 'data-value' );
		if ( t.add ) {
			button.setAttribute( 'aria-label', t.add.replace( '%s', value ) );
		}
		button.addEventListener( 'click', function () {
			var input = document.getElementById( button.getAttribute( 'data-target' ) );
			if ( ! input ) {
				return;
			}
			var parts = input.value.split( ',' ).map( function ( part ) {
				return part.trim();
			} ).filter( Boolean );
			var message = '';
			if ( parts.indexOf( value ) === -1 ) {
				// Never cut a selector in half: the field holds at most 200 characters.
				if ( parts.concat( [ value ] ).join( ', ' ).length > 200 ) {
					message = t.tooLong || '';
				} else {
					parts.push( value );
				}
			}
			input.value = parts.join( ', ' );
			check( input, message );
			input.focus();
		} );
	} );
}() );
