# Play, damn it!

[![Built with Barback UI — 30+ UI components, app helpers, and a CLI for BUSY Bar apps](docs/barback-banner.png)](https://busy-barback-ui.vercel.app/)

See what you're playing on Steam, who's online, and what's on sale in your wishlist, right on your BUSY Bar.

## Gaming animations

Choose an animation under **Gaming icon** in the app settings.

### Health Orb

![Health Orb drains and refills after a potion](docs/health-orb.gif)

### D20 dice

![D20 dice bounces and rolls a new number](docs/d20-dice.gif)

## Set up Steam

1. Open **Play, damn it!** on your BUSY Bar.
2. On your phone or computer, visit [playdamnit.com/busybar](https://playdamnit.com/busybar), enter the code shown on the bar, and sign in through Steam.
3. Make your game details public in Steam. To use Friends and Sales, make your friends list and wishlist public too.

![The BUSY Bar shows the pairing address and an eight-character example code](docs/busybar-pairing-code.png)

![The Playdamnit pairing page with the example code and the Sign in with Steam button](docs/busybar-pairing-steam.png)

The status light blinks green once when the bar detects a game launch. You can turn this off in the app settings.

## On the bar

Press **Start** to cycle through Home, Game, Friends, and Sales. Turn the wheel to browse, press it to open a deal, and press **Back** to close the card or exit. Hold **Start** to toggle animations for the current session.

## Build and install

Requires Node.js 24 or 25 and pnpm 12.

```sh
pnpm install
pnpm build
pnpm app:install # BUSY Bar connected over USB
```

[MIT License](LICENSE)
