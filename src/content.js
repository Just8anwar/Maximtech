// All page text about tweaks lives here. It is written into the HTML when the site is built.
export const DISCORD = "https://discord.gg/nE65PBj6PZ";
export const CHECKER = "https://github.com/Just8anwar/gaming-pc-check";

const YES = "yes", DEP = "depends", MYTH = "myth";
export const VERDICT = { yes: "Worth it", depends: "Depends", myth: "Myth" };

export const chapters = [
  {
    id: "fans", name: "Fans", alt: "a case fan",
    tweaks: [
      { v: YES, title: "Clean out the dust", text: "Dust on fans, vents and heatsinks traps heat, and a hot chip slows itself down. This one is your job. I tell you what to clean and how.",
        helps: "Any PC that got louder or hotter with age", risk: "Low. PC off, unplugged, and hold the blades still", undo: "Nothing to undo",
        src: ["Processor maker's overheating guide", "https://www.intel.com/content/www/us/en/support/topics/wizard-overheating-processors.html"] },
      { v: DEP, title: "Set your own fan curve", text: "Factory curves often spin up too hard, too early. A smoother one can be quieter at the same safe temperature.",
        helps: "Fans that keep surging up and down", risk: "Too slow a curve runs hot, so we watch temperatures", undo: "Pick the default fan profile again",
        src: ["Fan maker's FAQ on fan settings", "https://noctua.at/en/support/faqs/how-do-i-optimise-my-fan-settings"] },
      { v: MYTH, title: "Fill every fan slot", text: "Going from no airflow to some makes a big difference. Going from four fans to five barely shows up in tests.",
        helps: "Fan sellers, mostly", risk: "Money spent and more noise", undo: "Unplug the extra fans",
        src: ["bit-tech, air cooling tests", "https://bit-tech.net/reviews/tech/the-big-cooling-investigation/8/"] },
    ],
  },
  {
    id: "gpu", name: "GPU", alt: "a graphics card",
    tweaks: [
      { v: YES, title: "Cap frames just under your refresh rate", text: "With a variable refresh rate screen, a cap at least 3 FPS below its maximum keeps sync working and avoids extra input lag.",
        helps: "Anyone with a variable refresh rate monitor", risk: "None to your hardware", undo: "Remove the cap",
        src: ["Blur Busters, input lag tests", "https://www.blurbusters.com/gsync/gsync101-input-lag-tests-and-settings/14/"] },
      { v: DEP, title: "Hardware GPU scheduling", text: "It moves some scheduling work from the processor to the card. Microsoft itself says most people shouldn't notice a big change.",
        helps: "Some newer cards and features that need it", risk: "Low. A few games may stutter", undo: "Same switch in Graphics settings, then restart",
        src: ["Microsoft, DirectX blog", "https://devblogs.microsoft.com/directx/hardware-accelerated-gpu-scheduling/"] },
      { v: MYTH, title: "Wipe the driver before every update", text: "Driver removal tools are for broken installs or a change of card brand. The maker of the best known one says not to use it every time.",
        helps: "Only people with a real driver problem", risk: "Wasted time, and a rough hour if it goes wrong", undo: "Install the driver again",
        src: ["The removal tool's own notes", "https://www.wagnardsoft.com/node/335"] },
    ],
  },
  {
    id: "ram", name: "RAM", alt: "a memory stick",
    tweaks: [
      { v: YES, title: "Run two matched sticks, in the right slots", text: "One stick, or two in the wrong slots, leaves the processor waiting on memory. The slowest frames usually suffer most.",
        helps: "PCs with one stick, or two side by side", risk: "Low. Power off before you move them", undo: "Move the sticks back",
        src: ["TechSpot, one stick against two", "https://www.techspot.com/article/3066-single-stick-vs-dual-channel-ram/"] },
      { v: DEP, title: "Turn on the memory's rated speed", text: "Fast memory often runs at a slow default until you pick its profile. That profile counts as overclocking, so I show you where it is and you decide.",
        helps: "Memory running below the speed on its box", risk: "Crashes if unstable, and it may affect the warranty", undo: "Set the memory profile back to default",
        src: ["Processor maker's page on memory profiles", "https://www.intel.com/content/www/us/en/gaming/extreme-memory-profile-xmp.html"] },
      { v: MYTH, title: "RAM cleaner apps", text: "Windows fills spare memory on purpose, to open things faster. Cleaners throw that away, so your PC has to load it all again.",
        helps: "Nobody", risk: "Stutter while things reload", undo: "Uninstall it",
        src: ["How-To Geek on memory optimizers", "https://www.howtogeek.com/171424/why-memory-optimizers-and-ram-boosters-are-worse-than-useless"] },
    ],
  },
  {
    id: "cpu", name: "CPU", alt: "a processor",
    tweaks: [
      { v: DEP, title: "Replace old thermal paste", text: "Paste carries heat from the chip to the cooler, and it can wear out. If your temperatures are fine, leave it alone.",
        helps: "Older PCs that run hot even when clean", risk: "Medium. You take the cooler off yourself", undo: "Clean it off and apply fresh paste",
        src: ["Processor maker's overheating checklist", "https://www.intel.com/content/www/us/en/support/articles/000005791/processors.html"] },
      { v: DEP, title: "High performance power plan", text: "Your processor already speeds up by itself in games. On most PCs this only adds heat and power use. On a few it steadies things.",
        helps: "Some older or oddly set up PCs", risk: "Low. More power used at idle", undo: "Switch back to Balanced",
        src: ["How-To Geek on power plans", "https://www.howtogeek.com/240840/should-you-use-the-balanced-power-saver-or-high-performance-power-plan-on-windows"] },
      { v: MYTH, title: "“Unlock all cores” in msconfig", text: "Windows uses every core already. That box is a testing tool, and it can only limit how many cores you get.",
        helps: "Nobody", risk: "You can end up with fewer cores", undo: "Untick the box and restart",
        src: ["Windows Report on the msconfig setting", "https://windowsreport.com/number-of-processors-msconfig/"] },
    ],
  },
  {
    id: "ssd", name: "SSD", alt: "a solid state drive",
    tweaks: [
      { v: YES, title: "Leave some space free", text: "A nearly full drive has to shuffle data around before it can write. Installs, updates and recordings slow down.",
        helps: "Drives that are almost full", risk: "Only deleting the wrong thing, so you choose what goes", undo: "Download the game again",
        src: ["How-To Geek on full drives", "https://www.howtogeek.com/165542/why-solid-state-drives-slow-down-as-you-fill-them-up/"] },
      { v: YES, title: "Keep drive optimization on", text: "Windows tells the drive which blocks are free, on a schedule. Some “tweak packs” switch that off. We check that it still runs.",
        helps: "Anyone who once ran a tweak pack", risk: "None", undo: "One switch in Optimize Drives",
        src: ["Scott Hanselman, with the Windows storage team", "https://www.hanselman.com/blog/the-real-and-complete-story-does-windows-defragment-your-ssd"] },
      { v: MYTH, title: "Defrag it yourself", text: "That advice comes from spinning hard drives. An SSD has no moving parts, and Windows already does the right upkeep.",
        helps: "Old hard drives, never SSDs", risk: "Extra wear for no gain", undo: "Stop doing it and leave Windows in charge",
        src: ["gHacks on defragmenting SSDs", "https://www.ghacks.net/2009/01/03/should-you-defragment-a-ssd/"] },
    ],
  },
  {
    id: "windows", name: "Windows", alt: "a cluttered desktop",
    tweaks: [
      { v: YES, title: "Stop apps from starting by themselves", text: "Launchers, updaters and chat apps all open with Windows and stay in the background. We keep the ones you use.",
        helps: "Slow starts, and PCs with little memory", risk: "Low. An app may not open until you click it", undo: "Turn it back on in Startup apps",
        src: ["Microsoft Support, startup apps", "https://support.microsoft.com/topic/3d219555-bc76-449d-ab89-0d2dd6307164"] },
      { v: YES, title: "Check your real refresh rate", text: "Windows can leave a 144 Hz monitor running at 60. It takes seconds to check, and you see the difference straight away.",
        helps: "Anyone with a fast monitor", risk: "None", undo: "Pick the old rate in the same menu",
        src: ["Microsoft Support, refresh rate", "https://support.microsoft.com/en-us/windows/change-your-screen-refresh-rate-c8ea729e-0678-015c-c415-f806f04aae5a"] },
      { v: DEP, title: "Turn off memory integrity", text: "Microsoft says it can cost some performance on some gaming PCs. It also guards against attacks, so I explain the trade and you decide.",
        helps: "Some PCs that are short on processor power", risk: "Real. Your PC is less protected", undo: "Switch it back on in Windows Security",
        src: ["Microsoft Support, gaming performance", "https://support.microsoft.com/en-us/topic/a255f612-2949-4373-a566-ff6f3f474613"] },
    ],
  },
];
