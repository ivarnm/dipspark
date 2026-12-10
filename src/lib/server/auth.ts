import { SvelteKitAuth } from "@auth/sveltekit"
import { PrismaAdapter } from "@auth/prisma-adapter"
import Slack from "@auth/sveltekit/providers/slack"
import prisma from "$lib/server/database"
 
export const { handle, signIn, signOut } = SvelteKitAuth({
  adapter: PrismaAdapter(prisma),
  providers: [Slack],
  callbacks: {
    // Add all user data to the session
    async session({ session }) {
      return session;
    },
    async signIn({ user, profile }) {
      if (user?.id && profile?.picture) {
        console.log(profile)
        await prisma.user.updateMany({
          where: { id: user.id },
          data: { image: profile.picture, name: profile.name },
        });
      }
      return true;
    }
  },
  trustHost: true,
})
