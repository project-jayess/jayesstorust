#include "jayess.h"

void use_library(void) {
    struct JayessOptionalNumber absent = {0};
    struct JayessStatus_guarded status = guarded(1, absent);
    jayess_free_status_guarded(status);
    struct JayessStatus_store saved = store(42);
    jayess_free_status_store(saved);
}
