"use client";

import Link from "next/link";
import { toast } from "sonner";
import { useState } from "react";
import { ArrowRightIcon, PlusIcon, VideoIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";

import { useTRPC } from "@/trpc/client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/error-state";
import { useConfirm } from "@/hooks/use-confirm";
import { LoadingState } from "@/components/loading-state";
import { GeneratedAvatar } from "@/components/generated-avatar";
import { NewMeetingDialog } from "@/modules/meetings/ui/components/new-meeting-dialog";

import { UpdateAgentDialog } from "../components/update-agent-dialog";
import { AgentIdViewHeader } from "../components/agent-id-view-header";

interface Props {
  agentId: string;
}

export const AgentIdView = ({ agentId }: Props) => {
  const trpc = useTRPC();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [updateAgentDialogOpen, setUpdateAgentDialogOpen] = useState(false);
  const [newMeetingDialogOpen, setNewMeetingDialogOpen] = useState(false);

  const { data } = useSuspenseQuery(
    trpc.agents.getOne.queryOptions({ id: agentId })
  );

  const removeAgent = useMutation(
    trpc.agents.remove.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries(
          trpc.agents.getMany.queryOptions({})
        );
        // TODO: Invalidate free tier usage
        router.push("/agents");
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );

  const [RemoveConfirmation, confirmRemove] = useConfirm(
    "Are you sure?",
    `The following action will remove ${data.meetingCount} associated meetings`
  );

  const handleRemoveAgent = async () => {
    const ok = await confirmRemove();

    if (!ok) return;

    await removeAgent.mutateAsync({ id: agentId });
  };

  return (
    <>
     <RemoveConfirmation />
     <UpdateAgentDialog open={updateAgentDialogOpen} onOpenChange={setUpdateAgentDialogOpen} initialValues={data}/>
     <NewMeetingDialog
       open={newMeetingDialogOpen}
       onOpenChange={setNewMeetingDialogOpen}
       defaultAgentId={agentId}
     />
      <div className="flex-1 py-4 px-4 md:px-8 flex flex-col gap-y-4">
        <AgentIdViewHeader
          agentId={agentId}
          agentName={data.name}
          onEdit={() => setUpdateAgentDialogOpen(true)}
          onRemove={handleRemoveAgent}
        />
        <div className="bg-white rounded-lg border">
          <div className="px-4 py-5 gap-y-5 flex flex-col col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-x-3">
                <GeneratedAvatar
                  variant="botttsNeutral"
                  seed={data.name}
                  className="size-10"
                />
                <h2 className="text-2xl font-medium">{data.name}</h2>
              </div>
              <div className="flex items-center gap-2">
                <Button onClick={() => setNewMeetingDialogOpen(true)}>
                  <PlusIcon />
                  Schedule Meeting
                </Button>
                <Button variant="outline" asChild>
                  <Link href={`/meetings?agentId=${encodeURIComponent(agentId)}`}>
                    View Meetings
                    <ArrowRightIcon />
                  </Link>
                </Button>
              </div>
            </div>
            <Link
              href={`/meetings?agentId=${encodeURIComponent(agentId)}`}
              className="w-fit"
            >
              <Badge
                variant="outline"
                className="flex items-center gap-x-2 [&>svg]:size-4 hover:bg-muted transition-colors"
              >
                <VideoIcon className="text-blue-700" />
                {data.meetingCount}{" "}
                {data.meetingCount === 1 ? "meeting" : "meetings"}
              </Badge>
            </Link>
            <div className="flex flex-col gap-y-4">
              <p className="text-lg font-medium">Instructions</p>
              <p className="text-neutral-800">{data.instructions}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export const AgentsIdViewLoading = () => {
  return (
    <LoadingState
      title="Loading Agents"
      description="This may take a few seconds"
    />
  );
};
export const AgentsIdViewError = () => {
  return (
    <ErrorState
      title="Error Loading Agents"
      description="Something went wrong"
    />
  );
};
