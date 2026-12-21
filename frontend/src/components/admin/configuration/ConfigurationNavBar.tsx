import {
  Box,
  Button,
  Group,
  AppShell,
  Stack,
  Text,
  ThemeIcon,
} from "@mantine/core";
import { createStyles } from "@mantine/emotion";
import Link from "next/link";
import { Dispatch, SetStateAction } from "react";
import {
  TbAt,
  TbBinaryTree,
  TbBucket,
  TbLock,
  TbMail,
  TbPalette,
  TbScale,
  TbServerBolt,
  TbSettings,
  TbShare,
  TbSocial,
} from "react-icons/tb";
import { FormattedMessage } from "react-intl";

export const categories = [
  { name: "General", icon: <TbSettings /> },
  { name: "Appearance", icon: <TbPalette /> },
  { name: "Share", icon: <TbShare /> },
  { name: "Email", icon: <TbMail /> },
  { name: "SMTP", icon: <TbAt /> },
  { name: "Security", icon: <TbLock /> },
  { name: "OAuth", icon: <TbSocial /> },
  { name: "LDAP", icon: <TbBinaryTree /> },
  { name: "S3", icon: <TbBucket /> },
  { name: "Cache", icon: <TbServerBolt /> },
  { name: "Legal", icon: <TbScale /> },
];

const useStyles = createStyles((theme) => ({
  navbar: {
    [`@media (max-width: ${theme.breakpoints.sm})`]: {
      height: "calc(100dvh - 60px)",
      maxHeight: "calc(100dvh - 60px)",
      overflowY: "auto",
    },
  },

  activeLink: {
    backgroundColor: theme.variantColorResolver({
      theme,
      variant: "light",
      color: theme.primaryColor,
    }).background,
    color: theme.variantColorResolver({
      theme,
      variant: "light",
      color: theme.primaryColor,
    }).color,

    borderRadius: theme.radius.sm,
    fontWeight: 600,
  },
}));

const ConfigurationNavBar = ({
  categoryId,
  isMobileNavBarOpened,
  setIsMobileNavBarOpened,
}: {
  categoryId: string;
  isMobileNavBarOpened: boolean;
  setIsMobileNavBarOpened: Dispatch<SetStateAction<boolean>>;
}) => {
  const { classes } = useStyles();
  return (
    <AppShell.Navbar className={classes.navbar} p="md">
      <AppShell.Section>
        <Text size="xs" c="dimmed" mb="sm">
          <FormattedMessage id="admin.config.title" />
        </Text>
        <Stack gap="xs">
          {categories.map((category) => (
            <Box
              p="xs"
              component={Link}
              onClick={() => setIsMobileNavBarOpened(false)}
              className={
                categoryId == category.name.toLowerCase()
                  ? classes.activeLink
                  : undefined
              }
              key={category.name}
              href={`/admin/config/${category.name.toLowerCase()}`}
            >
              <Group wrap="nowrap" gap="xs">
                <ThemeIcon
                  variant={
                    categoryId == category.name.toLowerCase()
                      ? "filled"
                      : "light"
                  }
                >
                  {category.icon}
                </ThemeIcon>
                <Text size="sm" sx={{ whiteSpace: "nowrap" }}>
                  <FormattedMessage
                    id={`admin.config.category.${category.name.toLowerCase()}`}
                  />
                </Text>
              </Group>
            </Box>
          ))}
        </Stack>
      </AppShell.Section>
      <Box hiddenFrom="sm">
        <Button
          mt="xl"
          pt="sm"
          pb="sm"
          variant="light"
          component={Link}
          href="/admin"
        >
          <FormattedMessage id="common.button.go-back" />
        </Button>
      </Box>
    </AppShell.Navbar>
  );
};

export default ConfigurationNavBar;
