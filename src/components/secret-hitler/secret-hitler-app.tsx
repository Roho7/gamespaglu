"use client";

import { HostOrJoinScreen } from "@/components/room/host-or-join-screen";
import { SecretHitlerRoomScreen } from "@/components/secret-hitler/secret-hitler-room-screen";
import { SecretHitlerRules, ShRoleTable } from "@/components/secret-hitler/secret-hitler-rules";
import { useRoom } from "@/lib/hooks/use-room";

export function SecretHitlerApp() {
  const room = useRoom("secret-hitler");
  if (!room.state) {
    return (
      <HostOrJoinScreen
        title="Secret Hitler"
        palette="ballot"
        rules={<SecretHitlerRules />}
        aside={{ title: "Who's who", body: <ShRoleTable /> }}
        onCreate={(name) => void room.create(name)}
        onJoin={room.join}
        busy={room.status === "connecting"}
        error={room.error}
      />
    );
  }
  return (
    <SecretHitlerRoomScreen state={room.state} room={room} reconnecting={room.status === "connecting"} />
  );
}
