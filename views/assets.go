package views

import (
	"crypto/sha256"
	"fmt"

	publicfs "mattjs.me/public"
)

var (
	stylesheetURL     = assetURL("app.css")
	avatarURL         = assetURL("image/matt.png")
	socialImageURL    = assetURL("image/social-card.jpg")
	socialChipURL     = assetURL("image/social-chip.png")
	playlistCoverURL  = assetURL("image/pocket-oranges.jpg")
	mixStippleURL     = assetURL("image/blue/mix-stipple.webp")
	mixPhotoURL       = assetURL("image/blue/mix-photo.webp")
	inkCutwiseURL     = assetURL("image/blue/ink-cutwise.webp")
	inkPlateURL       = assetURL("image/blue/ink-plate.webp")
	blueScriptURL     = assetURL("js/blue.js")
	tagScriptURL      = assetURL("js/tag.js")
	faviconURL        = assetURL("favicon.ico")
	favicon32URL      = assetURL("favicon-32x32.png")
	favicon16URL      = assetURL("favicon-16x16.png")
	appleTouchIconURL = assetURL("apple-touch-icon.png")
)

// Version mutable assets by their content so a deployment bypasses old browser caches.
func assetURL(name string) string {
	data, err := publicfs.FS.ReadFile(name)
	if err != nil {
		panic(fmt.Sprintf("missing site asset %q: %v", name, err))
	}
	hash := sha256.Sum256(data)
	return fmt.Sprintf("/assets/%s?v=%x", name, hash[:8])
}

// picture is an illustration the hero prints in dots, with what it stands for and where that lives.
type picture struct {
	URL, Name, Href string
}

// heroDeck is printed one after another on the homepage's horizon (public/js/blue.js).
var heroDeck = []picture{
	{assetURL("image/blue/deck-gopher.webp"), "Gopher Nation", "/blog/gopher-nation"},
	{assetURL("image/blue/deck-console.webp"), "Simple Beginnings", "/blog/hex-editing"},
	{assetURL("image/blue/deck-zinc.webp"), "Zinc", "https://zinc.carbonsoft.sh"},
	{assetURL("image/blue/deck-orange.webp"), "pocket oranges.", "https://open.spotify.com/playlist/1r1aJIB5WP5dUk2jogtpf3"},
	{assetURL("image/blue/deck-desk.webp"), "All writing", "/blog"},
}
