import SealedDownloads from "../../../components/share/SealedDownloads";
import {
  ActionIcon,
  Box,
  Button,
  Center,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useModals } from "@mantine/modals";
import moment from "moment";
import { GetServerSidePropsContext } from "next";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { FormattedMessage } from "react-intl";
import { TbEdit, TbPlusMinus } from "react-icons/tb";
import Meta from "../../../components/Meta";
import AnonymousShareWarning from "../../../components/share/AnonymousShareWarning";
import DownloadAllButton from "../../../components/share/DownloadAllButton";
import FileList from "../../../components/share/FileList";
import showEnterPasswordModal from "../../../components/share/showEnterPasswordModal";
import showErrorModal from "../../../components/share/showErrorModal";
import showShareInformationsModal from "../../../components/share/showShareInformationsModal";
import useConfig from "../../../hooks/config.hook";
import useTranslate from "../../../hooks/useTranslate.hook";
import { useUploadPanel } from "../../../hooks/uiStyle.hook";
import useUser from "../../../hooks/user.hook";
import shareService from "../../../services/share.service";
import { MyShare, Share as ShareType } from "../../../types/share.type";
import toast from "../../../utils/toast.util";
import { byteToHumanSizeString } from "../../../utils/fileSize.util";
import { getQueryString } from "../../../utils/router.util";
import { HoverTip } from "../../../components/core/HoverTip";

export function getServerSideProps(context: GetServerSidePropsContext) {
  return {
    props: { shareId: context.params!.shareId },
  };
}

const Share = ({ shareId }: { shareId: string }) => {
  const modals = useModals();
  const router = useRouter();
  const [share, setShare] = useState<ShareType>();
  const [isRestricted, setIsRestricted] = useState(false);
  const { user } = useUser();
  const uploadPanel = useUploadPanel();
  const config = useConfig();
  const t = useTranslate();

  const isOwner = !!user && !!share && share.creator?.id === user.id;

  const isOwnerOrAdmin =
    !!user && !!share && (share.creator?.id === user.id || user.isAdmin);
  const recipientId = getQueryString(router.query.recipient);

  const isAnonymousShare = !!share && !share.creator;
  const showAnonymousWarning =
    isAnonymousShare &&
    config.get("share.warnAnonymousShares") &&
    (!user || config.get("share.warnAnonymousSharesForLoggedInUsers"));

  const handleEditClick = async () => {
    try {
      // an admin editing someone else's share, or an anonymous one, only
      // finds it in the list of all shares
      const myShares = isOwner
        ? await shareService.getMyShares()
        : await shareService.list();
      const myShare = myShares.find((s) => s.id === shareId);
      if (!myShare) return;
      showShareInformationsModal(
        modals,
        myShare,
        parseInt(config.get("share.maxSize")),
        config.get("general.appUrl"),
        config.get("general.appUrl", true),
        user?.isAdmin
          ? { value: 0, unit: "days" }
          : config.get("share.maxExpiration"),
        (updatedShare: MyShare) => {
          setShare((prev) =>
            prev
              ? {
                  ...prev,
                  name: updatedShare.name,
                  description: updatedShare.description,
                  expiration: updatedShare.expiration,
                  hasPassword:
                    updatedShare.security?.passwordProtected ??
                    prev.hasPassword,
                }
              : prev,
          );
        },
        true,
      );
    } catch (e) {
      toast.axiosError(e);
    }
  };

  const getShareToken = async (password?: string) => {
    await shareService
      .getShareToken(shareId, password)
      .then(() => {
        modals.closeAll();
        getFiles();
      })
      .catch((e) => {
        const { error } = e.response.data;
        if (error == "share_max_views_exceeded") {
          showErrorModal(
            modals,
            t("share.error.visitor-limit-exceeded.title"),
            t("share.error.visitor-limit-exceeded.description"),
            "go-home",
          );
        } else if (error == "share_password_required") {
          showEnterPasswordModal(modals, getShareToken);
        } else {
          toast.axiosError(e);
        }
      });
  };

  const getFiles = async () => {
    shareService
      .get(shareId)
      .then((share) => {
        setShare(share);
      })
      .catch((e) => {
        const { error } = e.response.data;
        if (e.response.status == 404) {
          if (error == "share_removed") {
            showErrorModal(
              modals,
              t("share.error.removed.title"),
              e.response.data.message,
              "go-home",
            );
          } else {
            showErrorModal(
              modals,
              t("share.error.not-found.title"),
              t("share.error.not-found.description"),
              "go-home",
            );
          }
        } else if (
          e.response.status == 403 &&
          error == "share_restricted_to_recipients"
        ) {
          setIsRestricted(true);
        } else if (e.response.status == 403 && error == "private_share") {
          showErrorModal(
            modals,
            t("share.error.access-denied.title"),
            t("share.error.access-denied.description"),
          );
        } else if (error == "share_password_required") {
          showEnterPasswordModal(modals, getShareToken);
        } else if (error == "share_token_required") {
          getShareToken();
        } else {
          showErrorModal(
            modals,
            t("common.error"),
            t("common.error.unknown"),
            "go-home",
          );
        }
      });
  };

  useEffect(() => {
    getFiles();
  }, []);

  if (share?.encrypted) return <SealedDownloads share={share} />;

  if (isRestricted) {
    return (
      <Center style={{ height: "70vh" }}>
        <Stack align="center" gap="md">
          <Title order={3}>
            <FormattedMessage id="share.error.restricted.title" />
          </Title>
          <Text c="dimmed" ta="center">
            <FormattedMessage id="share.error.restricted.description" />
          </Text>
          <Button
            component={Link}
            href={`/auth/signIn?redirect=/share/${shareId}`}
          >
            <FormattedMessage id="share.error.restricted.button" />
          </Button>
        </Stack>
      </Center>
    );
  }

  return (
    <>
      <Meta
        title={t("share.title", { shareId: share?.name || shareId })}
        description={t("share.description")}
      />

      {showAnonymousWarning && <AnonymousShareWarning />}

      {uploadPanel ? (
        <Paper p="lg" mx="auto" sx={{ maxWidth: 900 }}>
          <Group justify="space-between" mb="lg">
            <Box style={{ maxWidth: "70%" }}>
              <Title order={3}>{share?.name || share?.id}</Title>
              <Text size="sm">{share?.description}</Text>
              {share?.files?.length > 0 && (
                <Text size="sm" c="dimmed" mt={5}>
                  <FormattedMessage
                    id="share.fileCount"
                    values={{
                      count: share?.files?.length || 0,
                      size: byteToHumanSizeString(
                        share?.files?.reduce(
                          (total: number, file: { size: string }) =>
                            total + parseInt(file.size),
                          0,
                        ) || 0,
                      ),
                    }}
                  />
                </Text>
              )}
            </Box>

            <Group gap="xs">
              {isOwner && (
                <HoverTip label={t("account.shares.button.edit")}>
                  <Link href={`/share/${shareId}/edit`}>
                    <ActionIcon variant="light" color="orange" size="lg">
                      <TbPlusMinus />
                    </ActionIcon>
                  </Link>
                </HoverTip>
              )}
              {isOwnerOrAdmin && (
                <HoverTip label={t("common.button.edit")}>
                  <ActionIcon
                    variant="light"
                    color="blue"
                    size="lg"
                    onClick={handleEditClick}
                  >
                    <TbEdit />
                  </ActionIcon>
                </HoverTip>
              )}
              {share?.files.length > 1 && !uploadPanel && (
                <DownloadAllButton
                  shareId={shareId}
                  files={share!.files}
                  recipientId={recipientId}
                  warnAnonymous={showAnonymousWarning}
                />
              )}
            </Group>
          </Group>
          <Text size="xs" c="dimmed" mt={-8} mb="md">
            {share?.creator?.username && (
              <>
                <FormattedMessage
                  id="share.precision.from"
                  values={{ name: share.creator.username }}
                />
                {" · "}
              </>
            )}
            {share &&
              (moment(share.expiration).unix() === 0
                ? t("upload.modal.completed.never-expires")
                : t("upload.modal.completed.expires-on", {
                    expiration: moment(share.expiration).format("LLL"),
                  }))}
          </Text>
          <FileList
            files={share?.files}
            setShare={setShare}
            share={share!}
            isLoading={!share}
            recipientId={recipientId}
            warnAnonymous={showAnonymousWarning}
            isAdmin={!!user?.isAdmin}
          />
          {share?.files.length > 1 && (
            <Box mt="lg">
              <DownloadAllButton
                prominent
                shareId={shareId}
                files={share!.files}
                recipientId={recipientId}
                warnAnonymous={showAnonymousWarning}
              />
            </Box>
          )}
        </Paper>
      ) : (
        <>
          <Group justify="space-between" mb="lg">
            <Box style={{ maxWidth: "70%" }}>
              <Title order={3}>{share?.name || share?.id}</Title>
              <Text size="sm">{share?.description}</Text>
              {share?.files?.length > 0 && (
                <Text size="sm" c="dimmed" mt={5}>
                  <FormattedMessage
                    id="share.fileCount"
                    values={{
                      count: share?.files?.length || 0,
                      size: byteToHumanSizeString(
                        share?.files?.reduce(
                          (total: number, file: { size: string }) =>
                            total + parseInt(file.size),
                          0,
                        ) || 0,
                      ),
                    }}
                  />
                </Text>
              )}
            </Box>

            <Group gap="xs">
              {isOwner && (
                <HoverTip label={t("account.shares.button.edit")}>
                  <Link href={`/share/${shareId}/edit`}>
                    <ActionIcon variant="light" color="orange" size="lg">
                      <TbPlusMinus />
                    </ActionIcon>
                  </Link>
                </HoverTip>
              )}
              {isOwnerOrAdmin && (
                <HoverTip label={t("common.button.edit")}>
                  <ActionIcon
                    variant="light"
                    color="blue"
                    size="lg"
                    onClick={handleEditClick}
                  >
                    <TbEdit />
                  </ActionIcon>
                </HoverTip>
              )}
              {share?.files.length > 1 && !uploadPanel && (
                <DownloadAllButton
                  shareId={shareId}
                  files={share!.files}
                  recipientId={recipientId}
                  warnAnonymous={showAnonymousWarning}
                />
              )}
            </Group>
          </Group>

          <FileList
            files={share?.files}
            setShare={setShare}
            share={share!}
            isLoading={!share}
            recipientId={recipientId}
            warnAnonymous={showAnonymousWarning}
            isAdmin={!!user?.isAdmin}
          />
        </>
      )}
    </>
  );
};

export default Share;
