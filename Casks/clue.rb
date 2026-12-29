# frozen_string_literal: true

cask "clue" do
  version "2.0.0"
  sha256 :no_check

  url "https://github.com/justbiar/clue/releases/download/v#{version}/Clue-#{version}.zip"
  name "Clue"
  desc "See, edit and wire the Markdown files your Claude agents read"
  homepage "https://github.com/justbiar/clue"

  depends_on formula: "node"
  depends_on macos: ">= :ventura"

  app "Clue.app"

  zap trash: [
    "~/Library/Application Support/Clue",
    "~/Library/Logs/Clue.log",
    "~/Library/Preferences/dev.clue.app.plist",
  ]
end
