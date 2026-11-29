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
	grainURL          = assetURL("image/grain.webp")
	grainNightURL     = assetURL("image/grain-night.webp")
	grainWarmURL      = assetURL("image/grain-warm.webp")
	grainCoolURL      = assetURL("image/grain-cool.webp")
	grainDuskURL      = assetURL("image/grain-dusk.webp")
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

// artFor picks the grain painting that colours a post or project: warm for the hex-editing post and CutWise,
// cool for Go and Zinc, and the dusk painting for anything else.
func artFor(key string) string {
	switch key {
	case "hex-editing", "cutwise":
		return grainWarmURL
	case "gopher-nation", "zinc":
		return grainCoolURL
	}
	return grainDuskURL
}
