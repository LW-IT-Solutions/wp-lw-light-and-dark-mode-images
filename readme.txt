=== LW Light and Dark Mode Images ===
Contributors: lwitsolutions
Tags: dark mode, images, featured image, prefers-color-scheme, picture
Requires at least: 6.5
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 0.5.0
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Give the featured image and Image blocks a second version for the other color scheme. Visitors in dark or light mode see the matching image.

== Description ==

A diagram drawn on white glares on a dark site, and a dark screenshot disappears on a light one. LW Light and Dark
Mode Images lets authors add a second version of an image for the other color scheme. The browser picks the version
that matches the visitor's light or dark mode through a media query, without JavaScript. When the page loads, the
browser requests only the image that matches the visitor's color scheme.

* **Featured image:** a panel "Featured image for dark mode" in the post sidebar (a meta box in the classic editor).
* **Image block:** a panel "Image for dark mode" in the block settings and a moon button in the block toolbar that shows whether the block has a second image.
* **Output:** a standard `<picture>` element with a `<source media="(prefers-color-scheme: dark)">` and the regular `<img>` as fallback, including `srcset`, `sizes`, `width` and `height` of the second image.
* **Either direction:** if the site is dark by default, switch the setting and add light versions instead.
* **Theme switches:** if the theme has its own light/dark toggle, enter the CSS selectors it sets on the `<html>` or `<body>` element (for example `html.dark` and `html.light`). A small script then follows the visitor's choice, also for images added to the page later. It is loaded only on pages that are output with at least one image that has a second version; without selectors no script is loaded.

Posts without a second image are output unchanged.

= Scope and limits =

* Featured images printed through `the_post_thumbnail()` or the Post Featured Image block, and Image blocks (`core/image`), also the Image blocks inside a Gallery block. Cover and Media & Text blocks, background images and images in classic content are not changed.
* Every post type with featured images is supported. If a post type has no custom fields support, the block editor shows the "Featured image for dark mode" box in the sidebar instead of the panel.
* The second image should have the same aspect ratio as the regular one; the `<img>` keeps its own width and height attributes.
* The Image block lightbox (Enlarge on click) enlarges the regular image.
* Both versions are in the same HTML, so page caches need no special handling.
* If the visitor uses the theme's own light/dark toggle after the page has loaded, the browser loads the other image at that moment.

= Privacy =

No external requests, telemetry, cookies or visitor tracking. The plugin stores one option and, per post, the ID of the second featured image; Image blocks keep the ID in their own block attributes.

== Installation ==

1. Upload the lw-light-and-dark-mode-images folder to wp-content/plugins, or install the ZIP, and activate it.
2. Optional: under Settings > Media, choose whether your regular images are made for light or dark mode and enter the selectors of a theme switch.
3. Edit a post: choose the second featured image in the sidebar, or select an Image block and choose its second image in the block settings.

= How to use =

1. **Settings:** go to Settings > Media, section "Light and dark mode images". Under "Regular images are made for", choose "Light mode (the second image is shown in dark mode)" or "Dark mode (the second image is shown in light mode)", then click "Save Changes". The panel and button names below follow this choice; they are given here for the default, light mode.
2. **Theme switch (optional):** only if your theme has its own light/dark button, click "Set up selectors for the theme's own light/dark switch", then fill in "Selector when dark mode is chosen" and "Selector when light mode is chosen", or click one of the "Common selectors". The selector should match the `<html>` or `<body>` element. Leave both empty to follow the visitor's system setting.
3. **Image block:** in the block editor, select an Image block. Click the moon button in the block toolbar, or open the panel "Image for dark mode" in the block settings and click "Choose image". The panel shows both images side by side; a slider compares them, and a note warns when the aspect ratios differ or when both are the same file.
4. **Featured image:** in the block editor, open the Post tab of the sidebar and the panel "Featured image for dark mode", then click "Choose image". In the classic editor, use the meta box of the same name in the sidebar.
5. **Check the result:** view the post with your system set to light mode and to dark mode. Back under Settings > Media, "Coverage" shows how many featured images and Image blocks of the latest published posts and pages have a second image, and lists posts still without one.

== Frequently Asked Questions ==

= Does the visitor download both images? =

When the page loads, the browser requests only the image that matches the visitor's color scheme. If the visitor switches the theme's own light/dark toggle, the other image is loaded at that moment. Without a second image nothing changes.

= My theme has a light/dark button. Does the image follow it? =

Yes, if you enter the CSS selectors the theme sets on the `<html>` or `<body>` element, for example `[data-theme="dark"]` and `[data-theme="light"]`. The image then follows the switch right away. A selector that matches a different element is applied with the next change to the page. When neither selector matches, the system setting decides again.

= Another plugin already wraps my images in a picture element, for example for WebP. =

The second image is added as the first `<source>` of that `<picture>` element, so the browser checks it before the other sources. The second image is then delivered in its own file format.

= I switched "Regular images are made for". What happens to the second images I already chose? =

They keep their place but are now shown in the other mode. The settings screen warns before saving when second images are already set.

= What happens to existing content when I deactivate the plugin? =

The regular images are shown as before. The block attribute stays in the content and is ignored by WordPress. Uninstalling removes the setting and the stored references to second featured images, on multisite on every site; the image files stay in the media library.

== Upgrade Notice ==

= 0.5.0 =
Toolbar button and clearer notes in the editors, support for late or custom post types and existing picture elements, and a warning when the base scheme changes.

== Screenshots ==

1. The Image block: the second image for dark mode in the Content tab of the block settings, with the moon button in the block toolbar.
2. The same post with the system set to light mode and to dark mode: the browser picks the matching image.
3. The section under Settings > Media: preview, coverage of the latest posts, base color scheme and the expandable selectors for a theme's own light/dark switch.

== Changelog ==

= 0.5.0 =
* Block editor: a moon button in the Image block toolbar opens the media library for the second image and shows whether one is set.
* Block editor and classic editor: a note appears when the second image is the same file as the regular one, and when the post has no featured image yet. After "Remove" the keyboard focus moves to "Choose image"; screen readers hear that an image was chosen or removed.
* Block editor: Image blocks with an image from an external address show it in the comparison.
* Block editor: on WordPress 7.1 and later the panel for the second image sits in the Content tab of the block settings, next to the image itself, and stays open after "Remove".
* Post types that register late or have no custom fields support now get the second featured image; for the latter the box appears in the block editor sidebar.
* Output: the second image is also added when another plugin already wraps the image in a `<picture>` element, and featured images requested with a size given as width and height get it as well.
* Only image attachments are stored as the second featured image.
* Settings > Media: a warning before saving when the base scheme changes while second images are set; the selector fields for a theme switch are folded away until needed; Bootstrap's `[data-bs-theme]` is among the common selectors; the list of posts without a second image says how many more there are; the example images link to their post.
* High contrast mode and right-to-left languages are supported in all panels; the theme switch script reacts only to content that brings a second image.
* Readme: Image blocks inside a Gallery block are supported; tested up to WordPress 7.2.

= 0.4.0 =
* Renamed to LW Light and Dark Mode Images; the slug and text domain are now lw-light-and-dark-mode-images.
* Theme switches: the image follows any attribute change on `<html>` and `<body>`, for example `data-bs-theme`, and changes on `<body>` are no longer missed.
* Uninstalling on multisite removes the data of every site.
* Readme: new "How to use" section and more precise wording.

= 0.3.2 =
* The radio buttons of "Regular images are made for" stay round on phones.
* Coverage: "1 of 1 Image block has a second image" uses the singular where it applies.
* Coverage shares are written as "50%" without a space, also while they count up.

= 0.3.1 =
* Settings > Media: in "Preview as" the screen that is not shown keeps its contrast; it is only slightly smaller and less colorful instead of grayed out.

= 0.3.0 =
* Settings > Media: "Preview as" switches the example screens between this device, light and dark mode and names the image a visitor in that mode gets.
* The example screens show a real pair of images from a recent post, when one exists.
* New coverage figures: how many featured images and Image blocks of the latest 200 published posts and pages have a second image, as rings with the share.
* A list of recent posts still without a second image, each with a link to its editor; a check mark when every image has one.
* Block editor: a slider wipes between the regular and the second image, each on the background of its color scheme.
* Classic editor: the meta box shows the regular and the second featured image side by side and checks their aspect ratios.
* No change to the output of the front end or to what is stored.

= 0.2.0 =
* Settings > Media: two small example screens show which image visitors get in light and in dark mode, and follow the chosen base scheme right away.
* The base scheme is chosen from two cards with a sun and a moon symbol.
* The selector fields check the CSS syntax while typing and offer common selectors of theme switches with one click.
* Block editor: the panels show the regular and the second image side by side on light and dark backgrounds.
* Block editor: a warning appears when the two images have different aspect ratios.
* Classic editor: the preview of the second image sits on a background of its color scheme.
* The editor reads the images through getEntityRecord instead of the deprecated getMedia, so WordPress 6.9 and later log no deprecation notice.
* The Settings link on the Plugins screen opens the plugin section directly. Front-end output is unchanged.

= 0.1.1 =
* The script for theme switches is loaded only on pages that contain an image with a second version.
* The classic editor meta box prints its preview through wp_kses_post() and styles it with a class instead of inline styles.

= 0.1.0 =
* First release: second image for featured images and Image blocks, light or dark as the base scheme, optional theme switch selectors.
