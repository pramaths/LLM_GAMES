/**
 * Expose jQuery on window so chessboard.js (which expects window.jQuery) can find it.
 * Must be imported before the chessboard.js script.
 */
import $ from 'jquery';
(window as unknown as { jQuery: typeof $; $: typeof $ }).jQuery = $;
(window as unknown as { jQuery: typeof $; $: typeof $ }).$ = $;
