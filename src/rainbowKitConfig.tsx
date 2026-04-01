"use client"

import { getDefaultConfig } from "@rainbow-me/rainbowkit"
import { defineChain } from "viem"

const anvilLocal = defineChain({
    id: 31_337,
    name: "Anvil",
    nativeCurrency: { decimals: 18, name: "Ether", symbol: "ETH" },
    rpcUrls: {
        default: {
            http: ["http://127.0.0.1:8545"],
            webSocket: ["ws://127.0.0.1:8545"],
        },
    },
})

export default getDefaultConfig({
    appName: "NFT Marketplace",
    projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID!,
    chains: [anvilLocal],
    ssr: true,
})
