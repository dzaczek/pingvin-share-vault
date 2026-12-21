import { ReactNode, useState } from "react";
import { Table, UnstyledButton, Group } from "@mantine/core";
import { TbFolder, TbFolderOpen } from "react-icons/tb";
import { byteToHumanSizeString } from "../../utils/fileSize.util";

type Folder = {
  children: Map<string, Folder>;
  indices: number[];
  size: number;
  count: number;
};
const folder = (): Folder => ({
  children: new Map(),
  indices: [],
  size: 0,
  count: 0,
});

export default function FileTree<T extends { size: string | number }>({
  files,
  path,
  row,
}: {
  files: T[];
  path: (item: T) => string;
  row: (item: T, index: number) => ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(new Set<string>());
  const root = folder();
  files.forEach((file, index) => {
    let parent = root;
    for (const name of path(file).split("/").slice(0, -1).filter(Boolean)) {
      if (!parent.children.has(name)) parent.children.set(name, folder());
      parent = parent.children.get(name)!;
      parent.size += Number(file.size);
      parent.count++;
    }
    parent.indices.push(index);
  });
  const rows: ReactNode[] = [];
  function visit(parent: Folder, prefix: string, depth: number) {
    for (const [name, node] of parent.children) {
      const key = prefix + "/" + name;
      const closed = collapsed.has(key);
      rows.push(
        <Table.Tr key={key}>
          <Table.Td>
            <UnstyledButton
              aria-expanded={!closed}
              pl={depth * 16}
              onClick={() =>
                setCollapsed((prev) => {
                  const next = new Set(prev);
                  if (next.has(key)) next.delete(key);
                  else next.add(key);
                  return next;
                })
              }
            >
              <Group gap="xs" wrap="nowrap">
                {closed ? <TbFolder /> : <TbFolderOpen />}
                {name} ({node.count})
              </Group>
            </UnstyledButton>
          </Table.Td>
          <Table.Td>{byteToHumanSizeString(node.size)}</Table.Td>
          <Table.Td />
        </Table.Tr>,
      );
      if (!closed) visit(node, key, depth + 1);
    }
    for (const i of parent.indices) rows.push(row(files[i], i));
  }
  visit(root, "", 0);
  return <>{rows}</>;
}
