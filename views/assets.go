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
	carbonMarkURL     = assetURL("image/carbon-mark.webp")
	cutwiseIconURL    = assetURL("image/cutwise.webp")
	deskURL           = assetURL("image/paint/desk.webp")
	orangeURL         = assetURL("image/paint/orange.webp")
	zincURL           = assetURL("image/paint/zinc.webp")
	skyURL            = assetURL("image/paint/sky.webp")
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

// postArt is the painting made for a post (public/image/paint/<slug>.webp), or "" when it has none yet.
func postArt(slug string) string {
	name := "image/paint/" + slug + ".webp"
	if _, err := publicfs.FS.ReadFile(name); err != nil {
		return ""
	}
	return assetURL(name)
}
