"use client";

import HomeContent from "./HomeContent";

export default function HomeContentWrapper({ blogPosts = [], guidePosts = [] }: { blogPosts?: any[], guidePosts?: any[] }) {
  return <HomeContent blogPosts={blogPosts} guidePosts={guidePosts} />;
}
