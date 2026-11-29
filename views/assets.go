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
	portraitURL       = assetURL("image/blue/portrait.webp")
	mixStippleURL     = assetURL("image/blue/mix-stipple.webp")
	mixPhotoURL       = assetURL("image/blue/mix-photo.webp")
	inkMattURL        = assetURL("image/blue/ink-matt.webp")
	inkCutwiseURL     = assetURL("image/blue/ink-cutwise.webp")
	inkPlateURL       = assetURL("image/blue/ink-plate.webp")
	blueScriptURL     = assetURL("js/blue.js")
	// The pictures the hero prints in dots, in turn: the portrait, then three scenes
	heroPictures = portraitURL + " " + assetURL("image/blue/scene-the-great-man-is-he.webp") + " " + assetURL("image/blue/scene-the-tree-which-fills-the.webp") + " " + assetURL("image/blue/scene-what-is-great-in-man.webp")
	avatarScriptURL   = assetURL("js/avatar.js")
	bytesScriptURL    = assetURL("js/bytes.js")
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

