# The cask the release workflow publishes to LauraBeatris/homebrew-tap, with version and
# sha256 filled in for each release. Change the cask here, not in the tap.
cask "undertitle" do
  version "1.0"
  sha256 :no_check

  url "https://github.com/LauraBeatris/undertitle/releases/download/v#{version}/Undertitle-#{version}.dmg",
      verified: "github.com/LauraBeatris/undertitle/"
  name "Undertitle"
  desc "Subtitle strip for the browser's picture-in-picture window"
  homepage "https://undertitle.app/"

  livecheck do
    url :url
    strategy :github_latest
  end

  depends_on macos: :tahoe

  app "Undertitle.app"

  uninstall quit: "app.undertitle.Undertitle"

  zap trash: [
    "~/Library/Application Scripts/app.undertitle.Undertitle",
    "~/Library/Containers/app.undertitle.Undertitle",
  ]
end
