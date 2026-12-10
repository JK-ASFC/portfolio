/* LEONE — Installer-Imprimante-LEONE.exe
   Petit lanceur Windows : pose installer.ps1 (intégré au programme) dans le dossier temporaire,
   l'exécute avec les droits administrateur (demandés par le manifeste), puis affiche le résultat.
   Aucune donnée personnelle, aucun accès Internet : tout se passe entre le PC et l'imprimante (192.168.1.115). */
#ifndef UNICODE
#define UNICODE
#endif
#ifndef _UNICODE
#define _UNICODE
#endif
#include <windows.h>
#include <shellapi.h>
#include <stdio.h>
#include "script.h" /* const char LEONE_PS1[] : généré depuis installer.ps1 par build.sh */

static const wchar_t *TITLE = L"Imprimante LEONE · Canon PIXMA TS4150i";

static DWORD run_ps(const wchar_t *ps1, const wchar_t *extra) {
  wchar_t cmd[2048];
  swprintf(cmd, 2048, L"powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File \"%ls\" %ls", ps1, extra);
  STARTUPINFOW si; PROCESS_INFORMATION pi; ZeroMemory(&si, sizeof si); si.cb = sizeof si; ZeroMemory(&pi, sizeof pi);
  if (!CreateProcessW(NULL, cmd, NULL, NULL, FALSE, CREATE_NO_WINDOW, NULL, NULL, &si, &pi)) return 99;
  WaitForSingleObject(pi.hProcess, 120000);
  DWORD code = 99; GetExitCodeProcess(pi.hProcess, &code);
  CloseHandle(pi.hProcess); CloseHandle(pi.hThread);
  return code;
}

int WINAPI wWinMain(HINSTANCE h, HINSTANCE p, PWSTR args, int show) {
  (void)h; (void)p; (void)args; (void)show;
  if (MessageBoxW(NULL,
      L"Installer l'imprimante de la résidence sur ce PC ?\n\n"
      L"• Vérifie que tu es connecté au Wi-Fi « Leone R+1 ».\n"
      L"• Aucun téléchargement : Windows utilise son pilote intégré.\n\n"
      L"———\n"
      L"Install the residence printer on this PC?\n"
      L"Make sure you are on the “Leone R+1” Wi-Fi. Nothing to download.",
      TITLE, MB_YESNO | MB_ICONQUESTION) != IDYES) return 0;

  wchar_t dir[MAX_PATH], ps1[MAX_PATH];
  GetTempPathW(MAX_PATH, dir);
  swprintf(ps1, MAX_PATH, L"%lsleone-imprimante-install.ps1", dir);
  FILE *f = _wfopen(ps1, L"wb");
  if (!f) { MessageBoxW(NULL, L"Impossible d'écrire le fichier temporaire.\nCould not write the temporary file.", TITLE, MB_ICONERROR); return 1; }
  fwrite("\xEF\xBB\xBF", 1, 3, f); /* UTF-8 avec BOM pour PowerShell 5 */
  fwrite(LEONE_PS1, 1, sizeof(LEONE_PS1) - 1, f);
  fclose(f);

  DWORD code = run_ps(ps1, L"");
  if (code == 0) {
    if (MessageBoxW(NULL,
        L"✅ C'est installé !\n\nL'imprimante « Imprimante LEONE (Canon TS4150i) » apparaît maintenant quand tu fais Fichier → Imprimer (Ctrl + P).\n\n"
        L"Imprimer une page de test ?\n\n———\n✅ Installed! Pick “Imprimante LEONE” when you print (Ctrl + P).\nPrint a test page?",
        TITLE, MB_YESNO | MB_ICONINFORMATION) == IDYES) run_ps(ps1, L"-TestPage");
  } else if (code == 2) {
    MessageBoxW(NULL,
      L"📶 Imprimante introuvable.\n\nConnecte ton PC au Wi-Fi « Leone R+1 », vérifie que l'imprimante est allumée, puis relance ce programme.\n\n"
      L"———\nPrinter not found. Connect to the “Leone R+1” Wi-Fi, check the printer is on, then run this again.",
      TITLE, MB_ICONWARNING);
  } else {
    MessageBoxW(NULL,
      L"L'ajout automatique n'a pas marché.\n\nOn ouvre Paramètres → Imprimantes et scanners : clique « Ajouter un appareil » et choisis « Canon TS4100i series ».\n\n"
      L"———\nAutomatic setup failed. Settings → Printers & scanners will open: click “Add device” and pick “Canon TS4100i series”.",
      TITLE, MB_ICONWARNING);
    ShellExecuteW(NULL, L"open", L"ms-settings:printers", NULL, NULL, SW_SHOWNORMAL);
  }
  DeleteFileW(ps1);
  return 0;
}
