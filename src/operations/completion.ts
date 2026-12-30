import { Command } from 'commandpost';
import { RootOptions, RootArgs } from '../main';

// Build the lookup table once so pressing Tab never needs a running client.
function commandCases(command: Command<any, any>, path = ''): string[] {
  const commands: string[] = [];
  const options = ['-h', '--help'];
  const values: string[] = [];
  const children: string[] = [];

  for (const option of command.options) {
    const flags = [option.short, option.long].filter(Boolean);
    options.push(...flags);
    if (option.required) values.push(...flags);
  }
  for (const child of command.subCommands) {
    for (const name of [child.name, child._alias].filter(Boolean)) {
      commands.push(name);
      children.push(...commandCases(child, (path + ' ' + name).trim()));
    }
  }
  const entry =
    `      '${path}') commands='${commands.join(' ')}'; ` +
    `options='${options.join(' ')}'; values='${values.join(' ')}' ;;`;
  return [entry, ...children];
}

function bashCompletion(root: Command<any, any>): string {
  return `_tubectl() {
  local i word commands options values candidate path=''
  COMPREPLY=()
  for ((i=1; i<=COMP_CWORD; i++)); do
    word=\${COMP_WORDS[i]}
    case "$path" in
${commandCases(root).join('\n')}
    esac
    if (( i == COMP_CWORD )); then
      if [[ $word == -* ]]; then commands=$options; fi
      for candidate in $commands; do
        if [[ $candidate == "$word"* ]]; then COMPREPLY+=("$candidate"); fi
      done
      return 0
    fi
    if [[ $word == -- ]]; then
      return 0
    elif [[ " $values " == *" $word "* ]]; then
      ((i++))
    elif [[ " $commands " == *" $word "* ]]; then
      path=\${path:+"$path "}$word
    fi
  done
}
complete -F _tubectl tubectl
`;
}

export default class Completion {
  public static factory(root: Command<RootOptions, RootArgs>) {
    root
      .subCommand('completion')
      .description('Generate shell completion scripts')
      .subCommand('bash')
      .description('Print the Bash completion script')
      .action(() => process.stdout.write(bashCompletion(root)));
  }
}
