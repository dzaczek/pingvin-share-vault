import { Burger, Button, Group, AppShell, Box, Text } from "@mantine/core";
import Link from "next/link";
import { Dispatch, SetStateAction } from "react";
import { FormattedMessage } from "react-intl";
import useConfig from "../../../hooks/config.hook";
import Logo from "../../Logo";
import useHomeHref from "../../../hooks/homeHref.hook";

const ConfigurationHeader = ({
  isMobileNavBarOpened,
  setIsMobileNavBarOpened,
}: {
  isMobileNavBarOpened: boolean;
  setIsMobileNavBarOpened: Dispatch<SetStateAction<boolean>>;
}) => {
  const config = useConfig();
  const homeHref = useHomeHref();
  return (
    <AppShell.Header p="md">
      <div style={{ display: "flex", alignItems: "center", height: "100%" }}>
        <Group justify="space-between" w="100%">
          <Link href={homeHref} passHref>
            <Group>
              <Logo height={35} width={35} />
              <Text fw={600}>{config.get("general.appName")}</Text>
            </Group>
          </Link>
          <Box visibleFrom="sm">
            <Button variant="light" component={Link} href="/admin">
              <FormattedMessage id="common.button.go-back" />
            </Button>
          </Box>
        </Group>
        <Box hiddenFrom="sm">
          <Burger
            opened={isMobileNavBarOpened}
            onClick={() => setIsMobileNavBarOpened((o) => !o)}
            size="sm"
          />
        </Box>
      </div>
    </AppShell.Header>
  );
};

export default ConfigurationHeader;
