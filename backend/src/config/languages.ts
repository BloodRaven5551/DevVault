import { execFile } from "child_process";
import path from "path";

export interface LanguageConfig {
  id: string;
  label: string;
  monacoLanguage: string;
  filename: string;
  starterCode: string;
  requiredBinaries: string[];
  compile?: (sourcePath: string, outDir: string) => {
    command: string;
    args: string[];
    binaryPath: string;
  };
  run: (
    sourcePath: string,
    binaryPath: string | null,
    outDir: string
  ) => {
    command: string;
    args: string[];
  };
  installHint: string;
}

export interface LanguageInfo {
  id: string;
  label: string;
  monacoLanguage: string;
  filename: string;
  installed: boolean;
  installHint: string;
}

const EXE = process.platform === "win32" ? ".exe" : "";

export const LANGUAGES: LanguageConfig[] = [
  {
    id: "cpp",
    label: "C++20",
    monacoLanguage: "cpp",
    filename: "solution.cpp",
    starterCode: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    

    return 0;
}
`,
    requiredBinaries: ["g++"],
    compile: (sourcePath, outDir) => {
      const binaryPath = path.join(outDir, `sol${EXE}`);
      return {
        command: "g++",
        args: ["-std=c++20", "-O2", "-pipe", sourcePath, "-o", binaryPath],
        binaryPath,
      };
    },
    run: (_sourcePath, binaryPath) => ({ command: binaryPath!, args: [] }),
    installHint: "Install MSYS2 / MinGW g++ and add it to PATH.",
  },
  {
    id: "c",
    label: "C17",
    monacoLanguage: "c",
    filename: "solution.c",
    starterCode: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    
    return 0;
}
`,
    requiredBinaries: ["gcc"],
    compile: (sourcePath, outDir) => {
      const binaryPath = path.join(outDir, `sol${EXE}`);
      return {
        command: "gcc",
        args: ["-std=c17", "-O2", "-pipe", sourcePath, "-o", binaryPath, "-lm"],
        binaryPath,
      };
    },
    run: (_sourcePath, binaryPath) => ({ command: binaryPath!, args: [] }),
    installHint: "Install MSYS2 / MinGW gcc and add it to PATH.",
  },
  {
    id: "python",
    label: "Python 3",
    monacoLanguage: "python",
    filename: "solution.py",
    starterCode: `import sys


def solve() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    


if __name__ == "__main__":
    solve()
`,
    requiredBinaries: ["python"],
    run: (sourcePath) => ({ command: "python", args: [sourcePath] }),
    installHint: "Install Python 3 from python.org and add it to PATH.",
  },
  {
    id: "pypy3",
    label: "PyPy 3",
    monacoLanguage: "python",
    filename: "solution.pypy.py",
    starterCode: `import sys


def solve() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    


if __name__ == "__main__":
    solve()
`,
    requiredBinaries: ["pypy3"],
    run: (sourcePath) => ({ command: "pypy3", args: [sourcePath] }),
    installHint: "Install PyPy 3 from pypy.org and add it to PATH.",
  },
  {
    id: "javascript",
    label: "JavaScript (Node)",
    monacoLanguage: "javascript",
    filename: "solution.js",
    starterCode: `"use strict";
const fs = require("fs");

const input = fs.readFileSync(0, "utf8").trim().split(/\\s+/);
if (input.length === 0 || input[0] === "") process.exit(0);

`,
    requiredBinaries: ["node"],
    run: (sourcePath) => ({ command: "node", args: [sourcePath] }),
    installHint: "Install Node.js from nodejs.org.",
  },
  {
    id: "typescript",
    label: "TypeScript (Node)",
    monacoLanguage: "typescript",
    filename: "solution.ts",
    starterCode: `const fs = require("node:fs");

const input: string[] = fs.readFileSync(0, "utf8").trim().split(/\\s+/);
if (input.length === 0 || input[0] === "") process.exit(0);

`,
    requiredBinaries: ["node"],
    run: (sourcePath) => ({ command: "node", args: [sourcePath] }),
    installHint: "Install Node.js 22.6+ (supports running .ts directly).",
  },
  {
    id: "java",
    label: "Java",
    monacoLanguage: "java",
    filename: "Main.java",
    starterCode: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        
    }
}
`,
    requiredBinaries: ["javac", "java"],
    compile: (sourcePath, outDir) => ({
      command: "javac",
      args: ["-d", outDir, sourcePath],
      binaryPath: outDir,
    }),
    run: (_sourcePath, _binaryPath, outDir) => ({
      command: "java",
      args: ["-cp", outDir, "Main"],
    }),
    installHint: "Install JDK (e.g. Temurin 21) and add bin/ to PATH.",
  },
  {
    id: "kotlin",
    label: "Kotlin",
    monacoLanguage: "kotlin",
    filename: "Main.kt",
    starterCode: `import java.io.BufferedReader
import java.io.InputStreamReader

fun main() {
    val br = BufferedReader(InputStreamReader(System.` + "`in`" + `))
    
}
`,
    requiredBinaries: ["kotlinc", "java"],
    compile: (sourcePath, outDir) => {
      const jarPath = path.join(outDir, "sol.jar");
      return {
        command: "kotlinc",
        args: [sourcePath, "-include-runtime", "-d", jarPath],
        binaryPath: jarPath,
      };
    },
    run: (_sourcePath, binaryPath) => ({
      command: "java",
      args: ["-jar", binaryPath!],
    }),
    installHint: "Install Kotlin compiler (kotlinc) and JDK.",
  },
  {
    id: "rust",
    label: "Rust",
    monacoLanguage: "rust",
    filename: "solution.rs",
    starterCode: `use std::io::{self, Read};

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).unwrap();
    
}
`,
    requiredBinaries: ["rustc"],
    compile: (sourcePath, outDir) => {
      const binaryPath = path.join(outDir, `sol${EXE}`);
      return {
        command: "rustc",
        args: ["-O", sourcePath, "-o", binaryPath],
        binaryPath,
      };
    },
    run: (_sourcePath, binaryPath) => ({ command: binaryPath!, args: [] }),
    installHint: "Install Rust from rustup.rs.",
  },
  {
    id: "go",
    label: "Go",
    monacoLanguage: "go",
    filename: "solution.go",
    starterCode: `package main

import (
	"bufio"
	"fmt"
	"os"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()

	_ = in
	_ = fmt.Println
}
`,
    requiredBinaries: ["go"],
    compile: (sourcePath, outDir) => {
      const binaryPath = path.join(outDir, `sol${EXE}`);
      return {
        command: "go",
        args: ["build", "-o", binaryPath, sourcePath],
        binaryPath,
      };
    },
    run: (_sourcePath, binaryPath) => ({ command: binaryPath!, args: [] }),
    installHint: "Install Go from go.dev/dl.",
  },
  {
    id: "csharp",
    label: "C# (.NET)",
    monacoLanguage: "csharp",
    filename: "Solution.cs",
    starterCode: `using System;

class Program {
    static void Main() {
        
    }
}
`,
    requiredBinaries: ["csc"],
    compile: (sourcePath, outDir) => {
      const binaryPath = path.join(outDir, `sol${EXE}`);
      return {
        command: "csc",
        args: [`-out:${binaryPath}`, sourcePath],
        binaryPath,
      };
    },
    run: (_sourcePath, binaryPath) => ({ command: binaryPath!, args: [] }),
    installHint: "Install Mono (csc) or .NET SDK with csc on PATH.",
  },
  {
    id: "ruby",
    label: "Ruby",
    monacoLanguage: "ruby",
    filename: "solution.rb",
    starterCode: `input = STDIN.read.split
exit if input.empty?

`,
    requiredBinaries: ["ruby"],
    run: (sourcePath) => ({ command: "ruby", args: [sourcePath] }),
    installHint: "Install RubyInstaller from rubyinstaller.org.",
  },
  {
    id: "php",
    label: "PHP",
    monacoLanguage: "php",
    filename: "solution.php",
    starterCode: `<?php
$input = trim(stream_get_contents(STDIN));
if ($input === "") exit(0);

`,
    requiredBinaries: ["php"],
    run: (sourcePath) => ({ command: "php", args: [sourcePath] }),
    installHint: "Install PHP CLI and add it to PATH.",
  },
  {
    id: "perl",
    label: "Perl",
    monacoLanguage: "perl",
    filename: "solution.pl",
    starterCode: `use strict;
use warnings;

local $/;
my $input = <STDIN>;
`,
    requiredBinaries: ["perl"],
    run: (sourcePath) => ({ command: "perl", args: [sourcePath] }),
    installHint: "Install Strawberry Perl and add it to PATH.",
  },
  {
    id: "dart",
    label: "Dart",
    monacoLanguage: "dart",
    filename: "solution.dart",
    starterCode: `import 'dart:io';

void main() {
  final input = stdin.readLineSync();
  if (input == null) return;
  
}
`,
    requiredBinaries: ["dart"],
    run: (sourcePath) => ({ command: "dart", args: ["run", sourcePath] }),
    installHint: "Install Dart SDK from dart.dev.",
  },
  {
    id: "haskell",
    label: "Haskell",
    monacoLanguage: "plaintext",
    filename: "solution.hs",
    starterCode: `main :: IO ()
main = do
    input <- getContents
    putStr input
`,
    requiredBinaries: ["ghc"],
    compile: (sourcePath, outDir) => {
      const binaryPath = path.join(outDir, `sol${EXE}`);
      return {
        command: "ghc",
        args: ["-O2", sourcePath, "-o", binaryPath, "-outputdir", outDir],
        binaryPath,
      };
    },
    run: (_sourcePath, binaryPath) => ({ command: binaryPath!, args: [] }),
    installHint: "Install GHC via GHCup (haskell.org/ghcup).",
  },
];

const LANGUAGE_MAP = new Map(LANGUAGES.map((lang) => [lang.id, lang]));

export function getLanguageConfig(id?: string): LanguageConfig {
  return LANGUAGE_MAP.get((id ?? "cpp").toLowerCase()) ?? LANGUAGES[0];
}

function isBinaryAvailable(binary: string): Promise<boolean> {
  const probeCmd = process.platform === "win32" ? "where.exe" : "which";
  return new Promise((resolve) => {
    execFile(probeCmd, [binary], { timeout: 3000 }, (error) => {
      resolve(!error);
    });
  });
}

let cachedAvailability: { at: number; items: LanguageInfo[] } | null = null;

export async function listLanguagesWithAvailability(
  forceRefresh = false
): Promise<LanguageInfo[]> {
  if (
    !forceRefresh &&
    cachedAvailability &&
    Date.now() - cachedAvailability.at < 60_000
  ) {
    return cachedAvailability.items;
  }

  const uniqueBins = Array.from(
    new Set(LANGUAGES.flatMap((lang) => lang.requiredBinaries))
  );
  const binResults = await Promise.all(
    uniqueBins.map(async (bin) => [bin, await isBinaryAvailable(bin)] as const)
  );
  const available = new Map(binResults);

  const items: LanguageInfo[] = LANGUAGES.map((lang) => ({
    id: lang.id,
    label: lang.label,
    monacoLanguage: lang.monacoLanguage,
    filename: lang.filename,
    installed: lang.requiredBinaries.every((b) => available.get(b) === true),
    installHint: lang.installHint,
  }));

  cachedAvailability = { at: Date.now(), items };
  return items;
}
