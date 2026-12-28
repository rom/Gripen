// Package web holds the browser client: plain ES modules, no build step.
package web

import "embed"

// Files is everything the browser loads.
//
//go:embed index.html favicon.svg manifest.webmanifest css js i18n fonts assets
var Files embed.FS
