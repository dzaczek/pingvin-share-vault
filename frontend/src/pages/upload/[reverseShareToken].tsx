import { LoadingOverlay } from "@mantine/core";
import { useModals } from "@mantine/modals";
import { GetServerSidePropsContext } from "next";
import { useEffect, useState } from "react";
import Upload from ".";
import showErrorModal from "../../components/share/showErrorModal";
import shareService from "../../services/share.service";
import useTranslate from "../../hooks/useTranslate.hook";

export function getServerSideProps(context: GetServerSidePropsContext) {
  return {
    props: { reverseShareToken: context.params!.reverseShareToken },
  };
}

const Share = ({ reverseShareToken }: { reverseShareToken: string }) => {
  const modals = useModals();
  const t = useTranslate();
  const [readyToken, setReadyToken] = useState<string>();

  const [maxShareSize, setMaxShareSize] = useState(0);
  const [easy, setEasy] = useState(false);
  const [simplified, setSimplified] = useState(false);

  useEffect(() => {
    let active = true;
    shareService
      .setReverseShare(reverseShareToken)
      .then((reverseShareTokenData) => {
        if (!active) return;
        setMaxShareSize(parseInt(reverseShareTokenData.maxShareSize));
        setEasy(!!reverseShareTokenData.easyUpload);
        setSimplified(reverseShareTokenData.simplified);
        setReadyToken(reverseShareToken);
      })
      .catch(() => {
        if (!active) return;
        showErrorModal(
          modals,
          t("upload.reverse-share.error.invalid.title"),
          t("upload.reverse-share.error.invalid.description"),
          "go-home",
        );
      });
    return () => {
      active = false;
    };
  }, [reverseShareToken]);

  if (readyToken !== reverseShareToken) return <LoadingOverlay visible />;

  return (
    <Upload
      isReverseShare
      easyToken={easy && simplified ? reverseShareToken : undefined}
      maxShareSize={maxShareSize}
      simplified={simplified}
    />
  );
};

export default Share;
